-- =============================================================================
-- Quran Tadabbur — Complete Supabase Database Schema
-- Paste this entire file into the Supabase SQL Editor and click "Run"
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ---------------------------------------------------------------------------
-- Helper: auto-update updated_at timestamp
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- Helper: create public.users row when auth.users signs up
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.users (id, email, name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data ->> 'name',
      NEW.raw_user_meta_data ->> 'full_name',
      split_part(NEW.email, '@', 1)
    )
  );
  RETURN NEW;
END;
$$;

-- ---------------------------------------------------------------------------
-- 1. users
-- ---------------------------------------------------------------------------
CREATE TABLE public.users (
  id            UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email         TEXT UNIQUE NOT NULL,
  name          TEXT,
  streak        INTEGER NOT NULL DEFAULT 0,
  mercy_days    INTEGER NOT NULL DEFAULT 1,
  reading_plan  TEXT NOT NULL DEFAULT '90'
    CHECK (reading_plan IN ('30', '60', '90', '365', 'custom')),
  daily_goal    INTEGER NOT NULL DEFAULT 5,
  last_active   DATE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.users IS 'App profile linked 1:1 with auth.users';

-- ---------------------------------------------------------------------------
-- 2. verses_cache
-- ---------------------------------------------------------------------------
CREATE TABLE public.verses_cache (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  surah_num       INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num        INTEGER NOT NULL CHECK (ayah_num >= 1),
  arabic          TEXT NOT NULL,
  translation     TEXT NOT NULL,
  transliteration TEXT,
  audio_url       TEXT,
  words_json      JSONB,
  juz             INTEGER CHECK (juz BETWEEN 1 AND 30),
  UNIQUE (surah_num, ayah_num)
);

COMMENT ON TABLE public.verses_cache IS 'Cached Quran verse data from external API';

-- ---------------------------------------------------------------------------
-- 3. cross_references
-- ---------------------------------------------------------------------------
CREATE TABLE public.cross_references (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_surah  INTEGER NOT NULL CHECK (source_surah BETWEEN 1 AND 114),
  source_ayah   INTEGER NOT NULL CHECK (source_ayah >= 1),
  related_surah INTEGER NOT NULL CHECK (related_surah BETWEEN 1 AND 114),
  related_ayah  INTEGER NOT NULL CHECK (related_ayah >= 1),
  concept       TEXT NOT NULL,
  explanation   TEXT NOT NULL,
  connection_type TEXT NOT NULL DEFAULT 'theme'
    CHECK (connection_type IN ('word', 'theme', 'story')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.cross_references IS 'Thematic links between Quranic verses';

-- ---------------------------------------------------------------------------
-- 4. tadabbur_notes
-- ---------------------------------------------------------------------------
CREATE TABLE public.tadabbur_notes (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  surah_num       INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num        INTEGER NOT NULL CHECK (ayah_num >= 1),
  content         TEXT NOT NULL,
  tag             TEXT NOT NULL DEFAULT 'lesson'
    CHECK (tag IN ('lesson', 'question', 'action', 'gratitude', 'dua')),
  is_shared       BOOLEAN NOT NULL DEFAULT FALSE,
  claude_response TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.tadabbur_notes IS 'Personal tadabbur journal entries';

CREATE TRIGGER tadabbur_notes_set_updated_at
  BEFORE UPDATE ON public.tadabbur_notes
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 5. bookmarks
-- ---------------------------------------------------------------------------
CREATE TABLE public.bookmarks (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  surah_num   INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num    INTEGER NOT NULL CHECK (ayah_num >= 1),
  note        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, surah_num, ayah_num)
);

COMMENT ON TABLE public.bookmarks IS 'User-saved verse bookmarks';

-- ---------------------------------------------------------------------------
-- 6. community_feed
-- ---------------------------------------------------------------------------
CREATE TABLE public.community_feed (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tadabbur_id     UUID NOT NULL REFERENCES public.tadabbur_notes (id) ON DELETE CASCADE,
  surah_num       INTEGER NOT NULL CHECK (surah_num BETWEEN 1 AND 114),
  ayah_num        INTEGER NOT NULL CHECK (ayah_num >= 1),
  content_preview TEXT NOT NULL,
  tag             TEXT,
  hearts_count    INTEGER NOT NULL DEFAULT 0,
  is_approved     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE public.community_feed IS 'Shared tadabbur reflections visible in community';

-- ---------------------------------------------------------------------------
-- Auth trigger: auto-create users row on signup
-- ---------------------------------------------------------------------------
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Indexes
-- ---------------------------------------------------------------------------

-- users
CREATE INDEX idx_users_last_active ON public.users (last_active);
CREATE INDEX idx_users_reading_plan ON public.users (reading_plan);

-- verses_cache
CREATE INDEX idx_verses_cache_surah_num ON public.verses_cache (surah_num);
CREATE INDEX idx_verses_cache_ayah_num ON public.verses_cache (ayah_num);
CREATE INDEX idx_verses_cache_juz ON public.verses_cache (juz);

-- cross_references
CREATE INDEX idx_cross_references_source_surah ON public.cross_references (source_surah);
CREATE INDEX idx_cross_references_source_ayah ON public.cross_references (source_ayah);
CREATE INDEX idx_cross_references_related_surah ON public.cross_references (related_surah);
CREATE INDEX idx_cross_references_related_ayah ON public.cross_references (related_ayah);
CREATE INDEX idx_cross_references_source_pair
  ON public.cross_references (source_surah, source_ayah);

-- tadabbur_notes
CREATE INDEX idx_tadabbur_notes_user_id ON public.tadabbur_notes (user_id);
CREATE INDEX idx_tadabbur_notes_surah_num ON public.tadabbur_notes (surah_num);
CREATE INDEX idx_tadabbur_notes_ayah_num ON public.tadabbur_notes (ayah_num);
CREATE INDEX idx_tadabbur_notes_verse_pair
  ON public.tadabbur_notes (surah_num, ayah_num);
CREATE INDEX idx_tadabbur_notes_user_created
  ON public.tadabbur_notes (user_id, created_at DESC);
CREATE INDEX idx_tadabbur_notes_is_shared
  ON public.tadabbur_notes (is_shared) WHERE is_shared = TRUE;

-- bookmarks
CREATE INDEX idx_bookmarks_user_id ON public.bookmarks (user_id);
CREATE INDEX idx_bookmarks_surah_num ON public.bookmarks (surah_num);
CREATE INDEX idx_bookmarks_ayah_num ON public.bookmarks (ayah_num);
CREATE INDEX idx_bookmarks_verse_pair
  ON public.bookmarks (surah_num, ayah_num);

-- community_feed
CREATE INDEX idx_community_feed_surah_num ON public.community_feed (surah_num);
CREATE INDEX idx_community_feed_ayah_num ON public.community_feed (ayah_num);
CREATE INDEX idx_community_feed_tadabbur_id ON public.community_feed (tadabbur_id);
CREATE INDEX idx_community_feed_is_approved
  ON public.community_feed (is_approved, created_at DESC)
  WHERE is_approved = TRUE;

-- ---------------------------------------------------------------------------
-- Row Level Security (RLS)
-- ---------------------------------------------------------------------------
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.verses_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cross_references ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tadabbur_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_feed ENABLE ROW LEVEL SECURITY;

-- ---- users ----
CREATE POLICY "Users can view own profile"
  ON public.users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Inserts handled by handle_new_user() trigger (SECURITY DEFINER)

-- ---- verses_cache (public read, service-role write) ----
CREATE POLICY "Anyone can read verses cache"
  ON public.verses_cache FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Service role can insert verses cache"
  ON public.verses_cache FOR INSERT
  TO service_role
  WITH CHECK (TRUE);

CREATE POLICY "Service role can update verses cache"
  ON public.verses_cache FOR UPDATE
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Service role can delete verses cache"
  ON public.verses_cache FOR DELETE
  TO service_role
  USING (TRUE);

-- ---- cross_references (public read, service-role write) ----
CREATE POLICY "Anyone can read cross references"
  ON public.cross_references FOR SELECT
  TO anon, authenticated
  USING (TRUE);

CREATE POLICY "Service role can insert cross references"
  ON public.cross_references FOR INSERT
  TO service_role
  WITH CHECK (TRUE);

CREATE POLICY "Service role can update cross references"
  ON public.cross_references FOR UPDATE
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Service role can delete cross references"
  ON public.cross_references FOR DELETE
  TO service_role
  USING (TRUE);

-- ---- tadabbur_notes ----
CREATE POLICY "Users can view own tadabbur notes"
  ON public.tadabbur_notes FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Anyone can view shared tadabbur notes"
  ON public.tadabbur_notes FOR SELECT
  TO anon, authenticated
  USING (is_shared = TRUE);

CREATE POLICY "Users can insert own tadabbur notes"
  ON public.tadabbur_notes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own tadabbur notes"
  ON public.tadabbur_notes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own tadabbur notes"
  ON public.tadabbur_notes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---- bookmarks ----
CREATE POLICY "Users can view own bookmarks"
  ON public.bookmarks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own bookmarks"
  ON public.bookmarks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own bookmarks"
  ON public.bookmarks FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own bookmarks"
  ON public.bookmarks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- ---- community_feed ----
CREATE POLICY "Anyone can view approved community posts"
  ON public.community_feed FOR SELECT
  TO anon, authenticated
  USING (is_approved = TRUE);

CREATE POLICY "Authors can view own unapproved posts"
  ON public.community_feed FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.tadabbur_notes tn
      WHERE tn.id = community_feed.tadabbur_id
        AND tn.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can share own tadabbur to community feed"
  ON public.community_feed FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.tadabbur_notes tn
      WHERE tn.id = tadabbur_id
        AND tn.user_id = auth.uid()
        AND tn.is_shared = TRUE
    )
  );

CREATE POLICY "Service role can moderate community feed"
  ON public.community_feed FOR UPDATE
  TO service_role
  USING (TRUE)
  WITH CHECK (TRUE);

CREATE POLICY "Authors can delete own community posts"
  ON public.community_feed FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.tadabbur_notes tn
      WHERE tn.id = community_feed.tadabbur_id
        AND tn.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.users TO authenticated;
GRANT UPDATE ON public.users TO authenticated;

GRANT SELECT ON public.verses_cache TO anon, authenticated;
GRANT ALL ON public.verses_cache TO service_role;

GRANT SELECT ON public.cross_references TO anon, authenticated;
GRANT ALL ON public.cross_references TO service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.tadabbur_notes TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.bookmarks TO authenticated;

GRANT SELECT, INSERT, DELETE ON public.community_feed TO authenticated;
GRANT UPDATE ON public.community_feed TO service_role;

-- ---------------------------------------------------------------------------
-- Done
-- ---------------------------------------------------------------------------
