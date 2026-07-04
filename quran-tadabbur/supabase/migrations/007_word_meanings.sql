-- Full word meanings cache (JSON) + vocabulary Urdu column

CREATE TABLE IF NOT EXISTS public.word_meanings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word TEXT NOT NULL,
  surah_num INT NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num INT NOT NULL CHECK (ayah_num > 0),
  meanings_json JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (word, surah_num, ayah_num)
);

CREATE INDEX IF NOT EXISTS idx_word_meanings_lookup
  ON public.word_meanings (word, surah_num, ayah_num);

ALTER TABLE public.word_meanings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read word meanings cache"
  ON public.word_meanings FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Authenticated can insert word meanings cache"
  ON public.word_meanings FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

GRANT SELECT ON public.word_meanings TO anon, authenticated;
GRANT INSERT ON public.word_meanings TO authenticated;
GRANT ALL ON public.word_meanings TO service_role;

ALTER TABLE public.vocabulary
  ADD COLUMN IF NOT EXISTS urdu_meaning TEXT;
