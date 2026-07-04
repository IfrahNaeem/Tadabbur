-- Tasbeeh counter, daily log, Namaz tracker, Qaza debt, verse tasbeeh suggestions

-- ---------------------------------------------------------------------------
-- tasbeeh
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasbeeh (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  arabic TEXT,
  transliteration TEXT,
  translation TEXT,
  target_count INTEGER NOT NULL DEFAULT 33,
  current_count INTEGER NOT NULL DEFAULT 0,
  total_lifetime INTEGER NOT NULL DEFAULT 0,
  verse_reference TEXT,
  surah_num INTEGER CHECK (surah_num IS NULL OR surah_num BETWEEN 1 AND 114),
  ayah_num INTEGER CHECK (ayah_num IS NULL OR ayah_num >= 1),
  category TEXT NOT NULL DEFAULT 'general',
  is_daily BOOLEAN NOT NULL DEFAULT TRUE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasbeeh_user_date
  ON public.tasbeeh (user_id, date);

ALTER TABLE public.tasbeeh ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own tasbeeh"
  ON public.tasbeeh
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasbeeh TO authenticated;
GRANT ALL ON public.tasbeeh TO service_role;

-- ---------------------------------------------------------------------------
-- tasbeeh_log
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.tasbeeh_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  tasbeeh_id UUID NOT NULL REFERENCES public.tasbeeh(id) ON DELETE CASCADE,
  count INTEGER NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, tasbeeh_id, date)
);

ALTER TABLE public.tasbeeh_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own tasbeeh log"
  ON public.tasbeeh_log
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasbeeh_log TO authenticated;
GRANT ALL ON public.tasbeeh_log TO service_role;

-- ---------------------------------------------------------------------------
-- namaz_tracker
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.namaz_tracker (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  prayer_name TEXT NOT NULL,
  prayer_date DATE NOT NULL DEFAULT CURRENT_DATE,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('prayed', 'qaza', 'missed', 'pending')),
  prayer_type TEXT NOT NULL DEFAULT 'fard'
    CHECK (prayer_type IN ('fard', 'sunnah', 'nafl', 'witr', 'tarawih')),
  is_qaza BOOLEAN NOT NULL DEFAULT FALSE,
  qaza_for_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, prayer_name, prayer_date)
);

CREATE INDEX IF NOT EXISTS idx_namaz_user_date
  ON public.namaz_tracker (user_id, prayer_date);

ALTER TABLE public.namaz_tracker ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own namaz"
  ON public.namaz_tracker
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.namaz_tracker TO authenticated;
GRANT ALL ON public.namaz_tracker TO service_role;

-- ---------------------------------------------------------------------------
-- qaza_debt
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.qaza_debt (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  prayer_name TEXT NOT NULL,
  total_missed INTEGER NOT NULL DEFAULT 0,
  total_made_up INTEGER NOT NULL DEFAULT 0,
  remaining INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, prayer_name)
);

CREATE INDEX IF NOT EXISTS idx_qaza_user
  ON public.qaza_debt (user_id);

ALTER TABLE public.qaza_debt ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own qaza debt"
  ON public.qaza_debt
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.qaza_debt TO authenticated;
GRANT ALL ON public.qaza_debt TO service_role;

-- ---------------------------------------------------------------------------
-- verse_tasbeeh (public read suggestions)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.verse_tasbeeh (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  surah_num INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num INTEGER NOT NULL CHECK (ayah_num >= 1),
  tasbeeh_arabic TEXT NOT NULL,
  tasbeeh_name TEXT NOT NULL,
  transliteration TEXT,
  translation TEXT,
  recommended_count INTEGER NOT NULL DEFAULT 33,
  source TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (surah_num, ayah_num, tasbeeh_name)
);

ALTER TABLE public.verse_tasbeeh ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read verse tasbeeh"
  ON public.verse_tasbeeh
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

GRANT SELECT ON public.verse_tasbeeh TO anon, authenticated;
GRANT ALL ON public.verse_tasbeeh TO service_role;

INSERT INTO public.verse_tasbeeh (
  surah_num,
  ayah_num,
  tasbeeh_arabic,
  tasbeeh_name,
  transliteration,
  translation,
  recommended_count,
  source
)
VALUES
  (1, 1, 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ', 'Bismillah', 'Bismillahir Rahmanir Raheem', 'In the name of Allah, the Most Gracious, the Most Merciful', 21, 'Al-Fatiha 1:1'),
  (1, 2, 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ', 'Alhamdulillah', 'Alhamdulillahi Rabbil Aalameen', 'All praise is due to Allah, Lord of all worlds', 33, 'Al-Fatiha 1:2'),
  (2, 255, 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ', 'Ayatul Kursi', 'Allahu La Ilaha Illa Huwal Hayyul Qayyum', 'Allah - there is no deity except Him, the Ever-Living, the Sustainer', 1, 'Ayatul Kursi'),
  (112, 1, 'قُلْ هُوَ اللَّهُ أَحَدٌ', 'Surah Ikhlas', 'Qul Huwallahu Ahad', 'Say: He is Allah, the One', 3, 'Al-Ikhlas 112:1'),
  (2, 286, 'رَبَّنَا لَا تُؤَاخِذْنَا', 'Rabbana Dua', 'Rabbana la tuakhizna', 'Our Lord, do not impose blame upon us', 7, 'Al-Baqarah 2:286')
ON CONFLICT (surah_num, ayah_num, tasbeeh_name) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Auto-init qaza debt rows for new users
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.init_qaza_debt()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.qaza_debt (user_id, prayer_name, total_missed, total_made_up, remaining)
  VALUES
    (NEW.id, 'Fajr', 0, 0, 0),
    (NEW.id, 'Zuhr', 0, 0, 0),
    (NEW.id, 'Asr', 0, 0, 0),
    (NEW.id, 'Maghrib', 0, 0, 0),
    (NEW.id, 'Isha', 0, 0, 0)
  ON CONFLICT (user_id, prayer_name) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_created_init_qaza ON public.users;

CREATE TRIGGER on_user_created_init_qaza
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.init_qaza_debt();

-- Backfill qaza debt for existing users
INSERT INTO public.qaza_debt (user_id, prayer_name, total_missed, total_made_up, remaining)
SELECT u.id, p.prayer_name, 0, 0, 0
FROM public.users u
CROSS JOIN (
  VALUES ('Fajr'), ('Zuhr'), ('Asr'), ('Maghrib'), ('Isha')
) AS p(prayer_name)
ON CONFLICT (user_id, prayer_name) DO NOTHING;
