-- =============================================================================
-- Migration 016 — Fix community feed heart security
--
-- VULNERABILITY FIXED:
--   Migration 002 added this policy:
--     CREATE POLICY "Authenticated users can heart approved posts"
--     ON community_feed FOR UPDATE TO authenticated
--     USING (is_approved = TRUE) WITH CHECK (is_approved = TRUE);
--   + GRANT UPDATE ON community_feed TO authenticated;
--
--   This allowed ANY authenticated user to UPDATE ANY field on ANY approved
--   community post, including hearts_count, content_preview, tag, etc.
--
--   Attack: UPDATE community_feed SET hearts_count=99999 WHERE id='victim-post'
--           UPDATE community_feed SET content_preview='hacked' WHERE id='any-post'
--
-- FIX:
--   1. Drop the permissive policy
--   2. Revoke UPDATE from authenticated role
--   3. Create a SECURITY DEFINER function that is the ONLY way to toggle hearts
--   4. Add DB-level constraints: read_date range, tasbeeh count cap
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Step 1: Drop the overly permissive UPDATE policy
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Authenticated users can heart approved posts" ON public.community_feed;

-- ---------------------------------------------------------------------------
-- Step 2: Revoke broad UPDATE from authenticated
--         (service_role retains full access for moderation)
-- ---------------------------------------------------------------------------
REVOKE UPDATE ON public.community_feed FROM authenticated;

-- Re-grant UPDATE to service_role explicitly (in case revoke was too broad)
GRANT ALL ON public.community_feed TO service_role;

-- ---------------------------------------------------------------------------
-- Step 3: Atomic heart-toggle function
--
--   SECURITY DEFINER: runs as the function owner (DB superuser), bypasses RLS.
--   This is the ONLY code path that may modify hearts_count.
--   It atomically:
--     - Locks the target row (FOR UPDATE)
--     - Checks / inserts / deletes community_hearts
--     - Updates ONLY hearts_count (no other field is touched)
--   Returns JSON: { hearts_count, hearted, post_id }
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.toggle_community_heart(p_post_id UUID)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id       UUID := auth.uid();
  v_already_hearted BOOLEAN;
  v_current_count INTEGER;
  v_new_count     INTEGER;
  v_hearted       BOOLEAN;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  -- Lock the row to prevent race conditions on hearts_count
  SELECT hearts_count
  INTO   v_current_count
  FROM   public.community_feed
  WHERE  id = p_post_id
    AND  is_approved = TRUE
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Post not found or not approved';
  END IF;

  -- Check existing heart
  SELECT EXISTS (
    SELECT 1 FROM public.community_hearts
    WHERE user_id = v_user_id AND post_id = p_post_id
  ) INTO v_already_hearted;

  IF v_already_hearted THEN
    -- Remove heart
    DELETE FROM public.community_hearts
    WHERE user_id = v_user_id AND post_id = p_post_id;
    v_new_count := GREATEST(0, v_current_count - 1);
    v_hearted   := FALSE;
  ELSE
    -- Add heart (ON CONFLICT as safety net for the PK uniqueness)
    INSERT INTO public.community_hearts (user_id, post_id)
    VALUES (v_user_id, p_post_id)
    ON CONFLICT (user_id, post_id) DO NOTHING;
    v_new_count := v_current_count + 1;
    v_hearted   := TRUE;
  END IF;

  -- Update ONLY hearts_count — no other column is touched
  UPDATE public.community_feed
  SET    hearts_count = v_new_count
  WHERE  id = p_post_id;

  RETURN json_build_object(
    'hearts_count', v_new_count,
    'hearted',      v_hearted,
    'post_id',      p_post_id::text
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.toggle_community_heart(UUID) TO authenticated;

-- ---------------------------------------------------------------------------
-- Step 4: Guard reading log dates at the DB level
--   Prevents backdating more than 7 days or logging future dates.
--   NOTE: PostgreSQL CHECK constraints with mutable functions (now()) are
--   evaluated per-row at INSERT/UPDATE time, which is exactly what we need.
-- ---------------------------------------------------------------------------
ALTER TABLE public.physical_reading_log
  ADD CONSTRAINT chk_read_date_not_future
    CHECK (read_date <= CURRENT_DATE),
  ADD CONSTRAINT chk_read_date_not_too_old
    CHECK (read_date >= CURRENT_DATE - INTERVAL '7 days');

-- ---------------------------------------------------------------------------
-- Step 5: Cap tasbeeh counts at the DB level
-- ---------------------------------------------------------------------------
ALTER TABLE public.tasbeeh
  ADD CONSTRAINT chk_current_count_max
    CHECK (current_count BETWEEN 0 AND 100000);

ALTER TABLE public.tasbeeh
  ADD CONSTRAINT chk_total_lifetime_max
    CHECK (total_lifetime >= 0);
