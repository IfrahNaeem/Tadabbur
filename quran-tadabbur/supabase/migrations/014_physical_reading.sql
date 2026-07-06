-- Physical Quran reading log, daily surah tracker, surah streaks, overall progress

-- ---------------------------------------------------------------------------
-- physical_reading_log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.physical_reading_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  surah_num INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  surah_name TEXT NOT NULL,
  from_ayah INTEGER NOT NULL CHECK (from_ayah >= 1),
  to_ayah INTEGER NOT NULL CHECK (to_ayah >= from_ayah),
  total_ayahs_read INTEGER NOT NULL CHECK (total_ayahs_read >= 0),
  read_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reading_type TEXT NOT NULL DEFAULT 'physical'
    CHECK (reading_type IN ('physical', 'digital', 'both')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_physical_reading_user_date
  ON public.physical_reading_log (user_id, read_date);

ALTER TABLE public.physical_reading_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own physical reading"
  ON public.physical_reading_log
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.physical_reading_log TO authenticated;
GRANT ALL ON public.physical_reading_log TO service_role;

-- ---------------------------------------------------------------------------
-- daily_surah_tracker (Yaseen, Mulk, Waqiah, Kahf, etc.)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.daily_surah_tracker (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  surah_num INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  surah_name TEXT NOT NULL,
  surah_arabic TEXT NOT NULL,
  track_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE,
  frequency TEXT NOT NULL DEFAULT 'daily'
    CHECK (frequency IN ('daily', 'weekly', 'friday')),
  completed_at TIMESTAMPTZ,
  streak INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, surah_num, track_date)
);

CREATE INDEX IF NOT EXISTS idx_daily_surah_user_date
  ON public.daily_surah_tracker (user_id, track_date);

ALTER TABLE public.daily_surah_tracker ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own daily surah tracker"
  ON public.daily_surah_tracker
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_surah_tracker TO authenticated;
GRANT ALL ON public.daily_surah_tracker TO service_role;

-- ---------------------------------------------------------------------------
-- surah_streaks
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.surah_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  surah_num INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  surah_name TEXT NOT NULL,
  current_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  total_completions INTEGER NOT NULL DEFAULT 0,
  last_completed DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, surah_num)
);

CREATE INDEX IF NOT EXISTS idx_surah_streaks_user
  ON public.surah_streaks (user_id);

ALTER TABLE public.surah_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own surah streaks"
  ON public.surah_streaks
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.surah_streaks TO authenticated;
GRANT ALL ON public.surah_streaks TO service_role;

-- ---------------------------------------------------------------------------
-- quran_reading_progress
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.quran_reading_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  total_ayahs_read INTEGER NOT NULL DEFAULT 0,
  total_surahs_completed INTEGER NOT NULL DEFAULT 0,
  reading_streak INTEGER NOT NULL DEFAULT 0,
  best_streak INTEGER NOT NULL DEFAULT 0,
  last_read_date DATE,
  last_surah INTEGER CHECK (last_surah IS NULL OR last_surah BETWEEN 1 AND 114),
  last_ayah INTEGER CHECK (last_ayah IS NULL OR last_ayah >= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id)
);

ALTER TABLE public.quran_reading_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own reading progress"
  ON public.quran_reading_progress
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.quran_reading_progress TO authenticated;
GRANT ALL ON public.quran_reading_progress TO service_role;

-- ---------------------------------------------------------------------------
-- Auto-init reading progress for new users
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.init_reading_progress()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.quran_reading_progress (user_id, total_ayahs_read, reading_streak)
  VALUES (NEW.id, 0, 0)
  ON CONFLICT (user_id) DO NOTHING;

  INSERT INTO public.surah_streaks (user_id, surah_num, surah_name, current_streak, best_streak)
  VALUES
    (NEW.id, 36, 'Yaseen', 0, 0),
    (NEW.id, 56, 'Al-Waqiah', 0, 0),
    (NEW.id, 67, 'Al-Mulk', 0, 0),
    (NEW.id, 18, 'Al-Kahf', 0, 0)
  ON CONFLICT (user_id, surah_num) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_created_init_reading ON public.users;

CREATE TRIGGER on_user_created_init_reading
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.init_reading_progress();

-- Backfill for existing users
INSERT INTO public.quran_reading_progress (user_id, total_ayahs_read, reading_streak)
SELECT u.id, 0, 0
FROM public.users u
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO public.surah_streaks (user_id, surah_num, surah_name, current_streak, best_streak)
SELECT u.id, s.surah_num, s.surah_name, 0, 0
FROM public.users u
CROSS JOIN (
  VALUES
    (36, 'Yaseen'),
    (56, 'Al-Waqiah'),
    (67, 'Al-Mulk'),
    (18, 'Al-Kahf')
) AS s(surah_num, surah_name)
ON CONFLICT (user_id, surah_num) DO NOTHING;
