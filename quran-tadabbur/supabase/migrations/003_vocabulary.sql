-- Personal vocabulary list for saved Arabic words
CREATE TABLE IF NOT EXISTS public.vocabulary (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  surah_num INTEGER NOT NULL,
  ayah_num INTEGER NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  transliteration TEXT,
  root_letters TEXT,
  meaning TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, word, surah_num, ayah_num, position)
);

CREATE INDEX IF NOT EXISTS idx_vocabulary_user_id ON public.vocabulary(user_id);

ALTER TABLE public.vocabulary ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own vocabulary"
  ON public.vocabulary
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
