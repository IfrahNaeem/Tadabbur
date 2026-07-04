-- weekly_reports, word_explanations cache, claude_api_calls rate limiting

-- ---------------------------------------------------------------------------
-- word_explanations (shared cache per word + verse)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.word_explanations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  word TEXT NOT NULL,
  surah_num INT NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num INT NOT NULL CHECK (ayah_num > 0),
  explanation TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (word, surah_num, ayah_num)
);

ALTER TABLE public.word_explanations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read word explanations"
  ON public.word_explanations FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Authenticated users can insert word explanations"
  ON public.word_explanations FOR INSERT
  TO authenticated
  WITH CHECK (TRUE);

GRANT SELECT, INSERT ON public.word_explanations TO authenticated;
GRANT ALL ON public.word_explanations TO service_role;

-- ---------------------------------------------------------------------------
-- weekly_reports
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.weekly_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  summary TEXT NOT NULL,
  best_insight TEXT NOT NULL,
  theme TEXT NOT NULL,
  next_surah TEXT NOT NULL,
  action_step TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_weekly_reports_user_created
  ON public.weekly_reports (user_id, created_at DESC);

ALTER TABLE public.weekly_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own weekly reports"
  ON public.weekly_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own weekly reports"
  ON public.weekly_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT ON public.weekly_reports TO authenticated;
GRANT ALL ON public.weekly_reports TO service_role;

-- ---------------------------------------------------------------------------
-- claude_api_calls (rate limiting)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claude_api_calls (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  endpoint TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_claude_api_calls_rate_limit
  ON public.claude_api_calls (user_id, endpoint, created_at DESC);

ALTER TABLE public.claude_api_calls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own api call logs"
  ON public.claude_api_calls FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own api call logs"
  ON public.claude_api_calls FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT ON public.claude_api_calls TO authenticated;
GRANT ALL ON public.claude_api_calls TO service_role;
