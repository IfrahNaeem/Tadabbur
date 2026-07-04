-- Fix community sharing: auto-approve posts + author feed updates

-- Backfill previously shared posts that were stuck unapproved
UPDATE public.community_feed
SET is_approved = TRUE
WHERE is_approved = FALSE;

-- Authors can update their own community posts (e.g. edited reflection preview)
DROP POLICY IF EXISTS "Authors can update own community posts" ON public.community_feed;

CREATE POLICY "Authors can update own community posts"
  ON public.community_feed FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.tadabbur_notes tn
      WHERE tn.id = community_feed.tadabbur_id
        AND tn.user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.tadabbur_notes tn
      WHERE tn.id = community_feed.tadabbur_id
        AND tn.user_id = auth.uid()
    )
  );

-- Ensure tadabbur_notes has updated_at trigger
ALTER TABLE public.tadabbur_notes
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tadabbur_notes_set_updated_at ON public.tadabbur_notes;
DROP TRIGGER IF EXISTS update_tadabbur_notes_updated_at ON public.tadabbur_notes;

CREATE TRIGGER update_tadabbur_notes_updated_at
  BEFORE UPDATE ON public.tadabbur_notes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
