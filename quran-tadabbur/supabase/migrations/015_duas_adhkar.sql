-- Duas collection, per-dua progress, daily adhkar completion, and streaks

-- ---------------------------------------------------------------------------
-- duas (public curated content)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.duas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  title_urdu TEXT,
  arabic TEXT NOT NULL,
  transliteration TEXT,
  translation_english TEXT,
  translation_urdu TEXT,
  category TEXT NOT NULL
    CHECK (category IN ('morning', 'evening', 'sleep', 'waking', 'general')),
  order_num INTEGER NOT NULL DEFAULT 0,
  repeat_count INTEGER NOT NULL DEFAULT 1,
  source TEXT,
  source_urdu TEXT,
  benefits TEXT,
  benefits_urdu TEXT,
  audio_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (title, category)
);

CREATE INDEX IF NOT EXISTS idx_duas_category
  ON public.duas (category, order_num);

ALTER TABLE public.duas ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read duas"
  ON public.duas
  FOR SELECT
  TO anon, authenticated
  USING (TRUE);

GRANT SELECT ON public.duas TO anon, authenticated;
GRANT ALL ON public.duas TO service_role;

-- ---------------------------------------------------------------------------
-- dua_progress
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.dua_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  dua_id UUID NOT NULL REFERENCES public.duas(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  completed BOOLEAN NOT NULL DEFAULT FALSE,
  current_count INTEGER NOT NULL DEFAULT 0,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, dua_id, date)
);

CREATE INDEX IF NOT EXISTS idx_dua_progress_user_date
  ON public.dua_progress (user_id, date);

ALTER TABLE public.dua_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own dua progress"
  ON public.dua_progress
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.dua_progress TO authenticated;
GRANT ALL ON public.dua_progress TO service_role;

-- ---------------------------------------------------------------------------
-- adhkar_completion (daily morning/evening rollup)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.adhkar_completion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  morning_completed BOOLEAN NOT NULL DEFAULT FALSE,
  evening_completed BOOLEAN NOT NULL DEFAULT FALSE,
  morning_completed_at TIMESTAMPTZ,
  evening_completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_adhkar_completion_user_date
  ON public.adhkar_completion (user_id, date);

ALTER TABLE public.adhkar_completion ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own adhkar completion"
  ON public.adhkar_completion
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.adhkar_completion TO authenticated;
GRANT ALL ON public.adhkar_completion TO service_role;

-- ---------------------------------------------------------------------------
-- adhkar_streaks (per-user aggregate streaks)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.adhkar_streaks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  morning_current_streak INTEGER NOT NULL DEFAULT 0,
  morning_best_streak INTEGER NOT NULL DEFAULT 0,
  evening_current_streak INTEGER NOT NULL DEFAULT 0,
  evening_best_streak INTEGER NOT NULL DEFAULT 0,
  total_morning_completions INTEGER NOT NULL DEFAULT 0,
  total_evening_completions INTEGER NOT NULL DEFAULT 0,
  last_morning_date DATE,
  last_evening_date DATE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id)
);

ALTER TABLE public.adhkar_streaks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own adhkar streaks"
  ON public.adhkar_streaks
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.adhkar_streaks TO authenticated;
GRANT ALL ON public.adhkar_streaks TO service_role;

-- ---------------------------------------------------------------------------
-- Auto-init adhkar streaks for new users
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.init_adhkar_streaks()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.adhkar_streaks (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_user_created_init_adhkar_streaks ON public.users;

CREATE TRIGGER on_user_created_init_adhkar_streaks
  AFTER INSERT ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.init_adhkar_streaks();

INSERT INTO public.adhkar_streaks (user_id)
SELECT u.id
FROM public.users u
ON CONFLICT (user_id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- Seed duas
-- ---------------------------------------------------------------------------
INSERT INTO public.duas (
  title,
  title_urdu,
  arabic,
  transliteration,
  translation_english,
  translation_urdu,
  category,
  order_num,
  repeat_count,
  source,
  benefits
)
VALUES
  (
    'Waking Up Dua',
    'جاگنے کی دعا',
    'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    'Alhamdu lillahil-lathee ahyana ba''da ma amatana wa-ilayhin-nushoor',
    'All praise is for Allah who gave us life after having taken it from us and unto Him is the resurrection.',
    'تمام تعریف اللہ کے لیے جس نے ہمیں موت کے بعد زندگی دی اور اسی کی طرف اٹھنا ہے۔',
    'morning',
    1,
    1,
    'Sahih al-Bukhari 6312',
    'Gratitude to Allah for the blessing of a new day'
  ),
  (
    'Ayatul Kursi',
    'آیت الکرسی',
    'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ',
    'Allahu la ilaha illa huwal-Hayyul-Qayyoom...',
    'Allah - there is no deity except Him, the Ever-Living, the Sustainer of existence...',
    'اللہ، اس کے سوا کوئی معبود نہیں، وہ ہمیشہ زندہ ہے، سب کا تھامنے والا ہے...',
    'morning',
    2,
    1,
    'Quran 2:255',
    'Whoever recites this in the morning will be protected until evening'
  ),
  (
    'Surah Al-Ikhlas',
    'سورہ اخلاص',
    'قُلْ هُوَ اللَّهُ أَحَدٌ اللَّهُ الصَّمَدُ لَمْ يَلِدْ وَلَمْ يُولَدْ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    'Qul huwal-laahu ahad. Allaahus-samad. Lam yalid walam yoolad. Walam yakul-lahu kufuwan ahad.',
    'Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born. Nor is there to Him any equivalent.',
    'کہو: وہ اللہ ایک ہے۔ اللہ بے نیاز ہے۔ نہ اس نے کسی کو جنا اور نہ وہ جنا گیا۔ اور نہ کوئی اس کا ہمسر ہے۔',
    'morning',
    3,
    3,
    'Quran 112:1-4',
    'Equal to reciting one third of the Quran'
  ),
  (
    'Surah Al-Falaq',
    'سورہ فلق',
    'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ مِن شَرِّ مَا خَلَقَ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    'Qul a''oothu bi rabbil-falaq. Min sharri ma khalaq...',
    'Say: I seek refuge in the Lord of daybreak from the evil of that which He created...',
    'کہو: میں صبح کے رب کی پناہ مانگتا ہوں۔ اس کی مخلوق کے شر سے...',
    'morning',
    4,
    3,
    'Quran 113:1-5',
    'Protection from all evil and harm'
  ),
  (
    'Surah An-Nas',
    'سورہ ناس',
    'قُلْ أَعُوذُ بِرَبِّ النَّاسِ مَلِكِ النَّاسِ إِلَٰهِ النَّاسِ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
    'Qul a''oothu bi rabbin-naas. Malikin-naas. Ilaahin-naas...',
    'Say: I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind...',
    'کہو: میں انسانوں کے رب کی پناہ مانگتا ہوں، انسانوں کے بادشاہ کی...',
    'morning',
    5,
    3,
    'Quran 114:1-6',
    'Protection from Shaytan and evil whispers'
  ),
  (
    'Morning Sayyid al-Istighfar',
    'صبح کا سید الاستغفار',
    'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ',
    'Allahumma anta rabbee la ilaha illa ant, khalaqtanee wa-ana abduk...',
    'O Allah, You are my Lord, there is no god but You. You created me and I am Your slave...',
    'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں۔ تو نے مجھے پیدا کیا اور میں تیرا بندہ ہوں...',
    'morning',
    6,
    1,
    'Sahih al-Bukhari 6306',
    'Whoever says this in the morning with conviction and dies that day will enter Paradise'
  ),
  (
    'Morning SubhanAllah',
    'صبح کی تسبیح',
    'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    'Subhanallahi wa bihamdih',
    'Glory is to Allah and praise is to Him.',
    'اللہ پاک ہے اور اس کی تعریف ہے۔',
    'morning',
    7,
    100,
    'Sahih Muslim 2692',
    'Whoever says this 100 times in the morning, his sins will be forgiven'
  ),
  (
    'Morning Protection Dua',
    'صبح کی حفاظت کی دعا',
    'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    'Bismillahil-lathee la yadurru ma''as-mihi shay''un fil-ardi wala fis-sama''i wahuwa as-samee''ul-''aleem',
    'In the name of Allah with whose name nothing is harmed on earth nor in the heavens and He is the All-Seeing, All-Knowing.',
    'اللہ کے نام سے جس کے نام کے ساتھ زمین و آسمان میں کوئی چیز نقصان نہیں دے سکتی۔',
    'morning',
    8,
    3,
    'Abu Dawud 5088',
    'Whoever says this 3 times will not be afflicted by sudden calamity'
  ),
  (
    'Evening Dua — Entering Night',
    'شام کی دعا',
    'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ وَالْحَمْدُ لِلَّهِ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ',
    'Amsayna wa-amsal-mulku lillah, walhamdu lillah, la ilaha illallahu wahdahu la shareeka lah',
    'We have reached the evening and at this very time unto Allah belongs all sovereignty. All praise is for Allah...',
    'ہم نے شام کی اور اللہ ہی کی بادشاہت نے شام کی، تمام تعریف اللہ کے لیے ہے...',
    'evening',
    1,
    1,
    'Abu Dawud 5068',
    'Evening dhikr bringing blessings and protection'
  ),
  (
    'Ayatul Kursi Evening',
    'شام کی آیت الکرسی',
    'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
    'Allahu la ilaha illa huwal-Hayyul-Qayyoom',
    'Allah - there is no deity except Him, the Ever-Living, the Sustainer of existence.',
    'اللہ، اس کے سوا کوئی معبود نہیں، وہ ہمیشہ زندہ ہے۔',
    'evening',
    2,
    1,
    'Quran 2:255',
    'Whoever recites this in the evening will be protected until morning'
  ),
  (
    'Evening Ikhlas Falaq Nas',
    'شام کی تین قل',
    'قُلْ هُوَ اللَّهُ أَحَدٌ',
    'Qul huwal-laahu ahad',
    'Say: He is Allah, the One.',
    'کہو: وہ اللہ ایک ہے۔',
    'evening',
    3,
    3,
    'Abu Dawud 5082',
    'Sufficient for everything when recited 3 times morning and evening'
  ),
  (
    'Evening Sayyid al-Istighfar',
    'شام کا سید الاستغفار',
    'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ خَلَقْتَنِي وَأَنَا عَبْدُكَ',
    'Allahumma anta rabbee la ilaha illa ant...',
    'O Allah, You are my Lord, there is no god but You. You created me and I am Your slave...',
    'اے اللہ! تو میرا رب ہے، تیرے سوا کوئی معبود نہیں۔',
    'evening',
    4,
    1,
    'Sahih al-Bukhari 6306',
    'Whoever says this in the evening with conviction and dies that night will enter Paradise'
  ),
  (
    'Evening SubhanAllah',
    'شام کی تسبیح',
    'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    'Subhanallahi wa bihamdih',
    'Glory is to Allah and praise is to Him.',
    'اللہ پاک ہے اور اس کی تعریف ہے۔',
    'evening',
    5,
    100,
    'Sahih Muslim 2692',
    'Sins forgiven even if they are like the foam of the sea'
  ),
  (
    'Seeking Refuge Evening',
    'شام کی پناہ کی دعا',
    'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    'A''oothu bikalimatil-lahit-tammati min sharri ma khalaq',
    'I seek refuge in the perfect words of Allah from the evil of what He has created.',
    'میں اللہ کے کامل کلمات کی پناہ مانگتا ہوں اس کی مخلوق کے شر سے۔',
    'evening',
    6,
    3,
    'Sahih Muslim 2708',
    'Nothing will harm whoever says this in the evening'
  ),
  (
    'Sleep Dua',
    'سونے کی دعا',
    'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    'Bismika allahumma amootu wa-ahya',
    'In Your name O Allah, I die and I live.',
    'اے اللہ! تیرے نام کے ساتھ مرتا اور جیتا ہوں۔',
    'evening',
    7,
    1,
    'Sahih al-Bukhari 6324',
    'Dua before sleeping — sunnah of the Prophet ﷺ'
  ),
  (
    'Tasbeeh Before Sleep',
    'سونے سے پہلے کی تسبیح',
    'سُبْحَانَ اللَّهِ ، الْحَمْدُ لِلَّهِ ، اللَّهُ أَكْبَرُ',
    'SubhanAllah, Alhamdulillah, Allahu Akbar',
    'Glory be to Allah, All praise be to Allah, Allah is the Greatest.',
    'اللہ پاک ہے، تمام تعریف اللہ کے لیے، اللہ سب سے بڑا ہے۔',
    'evening',
    8,
    33,
    'Sahih al-Bukhari 5362',
    'Better than a servant for helping with fatigue'
  )
ON CONFLICT (title, category) DO NOTHING;
