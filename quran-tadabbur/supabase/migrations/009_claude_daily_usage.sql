-- Daily Claude API usage per user (development rate limiting)

CREATE TABLE IF NOT EXISTS public.claude_daily_usage (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  usage_date DATE NOT NULL DEFAULT ((NOW() AT TIME ZONE 'UTC')::DATE),
  call_count INT NOT NULL DEFAULT 0 CHECK (call_count >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, usage_date)
);

CREATE INDEX IF NOT EXISTS idx_claude_daily_usage_user_date
  ON public.claude_daily_usage (user_id, usage_date DESC);

ALTER TABLE public.claude_daily_usage ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own daily claude usage"
  ON public.claude_daily_usage FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own daily claude usage"
  ON public.claude_daily_usage FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own daily claude usage"
  ON public.claude_daily_usage FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE ON public.claude_daily_usage TO authenticated;
GRANT ALL ON public.claude_daily_usage TO service_role;

-- Atomically check daily limit and record the call
CREATE OR REPLACE FUNCTION public.consume_claude_quota(
  p_endpoint TEXT,
  p_daily_limit INT DEFAULT NULL
)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_date DATE := (NOW() AT TIME ZONE 'UTC')::DATE;
  v_count INT := 0;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_daily_limit IS NOT NULL AND p_daily_limit > 0 THEN
    INSERT INTO public.claude_daily_usage (user_id, usage_date, call_count)
    VALUES (v_user_id, v_date, 0)
    ON CONFLICT (user_id, usage_date) DO NOTHING;

    SELECT call_count INTO v_count
    FROM public.claude_daily_usage
    WHERE user_id = v_user_id AND usage_date = v_date
    FOR UPDATE;

    IF v_count >= p_daily_limit THEN
      RETURN json_build_object(
        'allowed', false,
        'used', v_count,
        'remaining', 0,
        'limit', p_daily_limit
      );
    END IF;

    UPDATE public.claude_daily_usage
    SET call_count = call_count + 1, updated_at = now()
    WHERE user_id = v_user_id AND usage_date = v_date;

    v_count := v_count + 1;
  END IF;

  INSERT INTO public.claude_api_calls (user_id, endpoint)
  VALUES (v_user_id, p_endpoint);

  RETURN json_build_object(
    'allowed', true,
    'used', v_count,
    'remaining', CASE
      WHEN p_daily_limit IS NULL OR p_daily_limit <= 0 THEN NULL
      ELSE GREATEST(0, p_daily_limit - v_count)
    END,
    'limit', p_daily_limit
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.consume_claude_quota(TEXT, INT) TO authenticated;
