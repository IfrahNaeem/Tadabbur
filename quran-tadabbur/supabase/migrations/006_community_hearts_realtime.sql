-- Per-user heart tracking + Supabase Realtime for community feed

-- ---------------------------------------------------------------------------
-- community_hearts
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_hearts (
  user_id   UUID NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  post_id   UUID NOT NULL REFERENCES public.community_feed (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (user_id, post_id)
);

CREATE INDEX IF NOT EXISTS idx_community_hearts_post_id
  ON public.community_hearts (post_id);

ALTER TABLE public.community_hearts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own community hearts"
  ON public.community_hearts FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own community hearts"
  ON public.community_hearts FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own community hearts"
  ON public.community_hearts FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, DELETE ON public.community_hearts TO authenticated;
GRANT ALL ON public.community_hearts TO service_role;

-- ---------------------------------------------------------------------------
-- Realtime: broadcast INSERT/UPDATE on approved community posts
-- (Run once; ignore error if table is already in publication)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.community_feed;
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

-- Full row data on UPDATE so hearts_count changes propagate correctly
ALTER TABLE public.community_feed REPLICA IDENTITY FULL;
