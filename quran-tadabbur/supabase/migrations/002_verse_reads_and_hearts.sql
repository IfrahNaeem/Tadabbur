-- =============================================================================
-- Quran Tadabbur — Supplemental migration
-- Run after schema.sql if not already applied
-- =============================================================================

-- Track verses a user has read (used by markVerseRead / getProgress)
CREATE TABLE IF NOT EXISTS public.verse_reads (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  surah_num   INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num    INTEGER NOT NULL CHECK (ayah_num >= 1),
  read_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, surah_num, ayah_num)
);

CREATE INDEX IF NOT EXISTS idx_verse_reads_user_id ON public.verse_reads (user_id);
CREATE INDEX IF NOT EXISTS idx_verse_reads_surah_num ON public.verse_reads (surah_num);
CREATE INDEX IF NOT EXISTS idx_verse_reads_ayah_num ON public.verse_reads (ayah_num);

ALTER TABLE public.verse_reads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own verse reads"
  ON public.verse_reads FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own verse reads"
  ON public.verse_reads FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own verse reads"
  ON public.verse_reads FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own verse reads"
  ON public.verse_reads FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.verse_reads TO authenticated;

-- Allow authenticated users to increment hearts on approved community posts
CREATE POLICY "Authenticated users can heart approved posts"
  ON public.community_feed FOR UPDATE
  TO authenticated
  USING (is_approved = TRUE)
  WITH CHECK (is_approved = TRUE);

GRANT UPDATE ON public.community_feed TO authenticated;
