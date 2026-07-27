// ---------------------------------------------------------------------------
// Reading plan & tag enums
// ---------------------------------------------------------------------------

export type ReadingPlan = "30" | "60" | "90" | "365" | "custom";

export type TadabburTag = "lesson" | "question" | "action" | "gratitude" | "dua";

export type CrossReferenceConnectionType = "word" | "theme" | "story";

export type RevelationType = "Meccan" | "Medinan";

export type PreferredLanguage = "english" | "urdu" | "both";

/** Language the user wrote their tadabbur in */
export type ReflectionLanguage = "english" | "urdu" | "both";

// ---------------------------------------------------------------------------
// Core domain types
// ---------------------------------------------------------------------------

/** Supabase `users` table row */
export type User = {
  id: string;
  email: string;
  name: string;
  streak: number;
  mercy_days: number;
  reading_plan: ReadingPlan;
  daily_goal: number;
  last_active: string | null;
  preferred_language?: PreferredLanguage;
  city?: string | null;
  country?: string | null;
  created_at: string;
};

/** Al-Quran Cloud API surah shape */
export interface Surah {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: RevelationType;
}

/** Single verse / ayah */
export interface Ayah {
  number: number;
  arabic: string;
  english: string;
  urdu: string;
  transliteration: string;
  numberInSurah: number;
  juz: number;
  surah: number;
  audio: string;
}

/** Word-by-word breakdown data */
export interface WordData {
  word: string;
  transliteration: string;
  translation: string;
  rootLetters: string;
  grammaticalRole: string;
  frequency: number;
  position: number;
}

/** Supabase `tadabbur_notes` table row */
export type TadabburNote = {
  id: string;
  user_id: string;
  surah_num: number;
  ayah_num: number;
  content: string;
  urdu_content?: string | null;
  language?: ReflectionLanguage | null;
  tag: TadabburTag;
  is_shared: boolean;
  claude_response: string | null;
  created_at: string;
  updated_at: string;
};

/** Supabase `cross_references` table row */
export type CrossReference = {
  id: string;
  source_surah: number;
  source_ayah: number;
  related_surah: number;
  related_ayah: number;
  concept: string;
  explanation: string;
  connection_type: CrossReferenceConnectionType;
  created_at?: string;
};

/** Supabase `bookmarks` table row */
export type Bookmark = {
  id: string;
  user_id: string;
  surah_num: number;
  ayah_num: number;
  note: string | null;
  created_at: string;
};

/** Supabase `community_feed` table row */
export type CommunityFeedPost = {
  id: string;
  tadabbur_id: string;
  surah_num: number;
  ayah_num: number;
  content_preview: string;
  urdu_content: string | null;
  language: ReflectionLanguage | null;
  tag: string | null;
  hearts_count: number;
  is_approved: boolean;
  created_at: string;
  /** Client-side field — not stored in the DB. True when the current user has hearted this post. */
  hearted?: boolean;
};

/** @deprecated Use CommunityFeedPost */
export type CommunityPost = CommunityFeedPost;

/** Supabase `verse_reads` table row */
export type VerseRead = {
  id: string;
  user_id: string;
  surah_num: number;
  ayah_num: number;
  read_at: string;
};

/** Supabase `vocabulary` table row */
export type VocabularyEntry = {
  id: string;
  user_id: string;
  word: string;
  surah_num: number;
  ayah_num: number;
  position: number;
  transliteration: string | null;
  root_letters: string | null;
  meaning: string | null;
  urdu_meaning: string | null;
  created_at: string;
};

/** Supabase `word_meanings` cache row */
export type WordMeaningsCache = {
  id: string;
  word: string;
  surah_num: number;
  ayah_num: number;
  meanings_json: import("@/lib/claude").WordMeaningsData;
  created_at: string;
};

/** Supabase `word_explanations` cache row */
export type WordExplanation = {
  id: string;
  word: string;
  surah_num: number;
  ayah_num: number;
  explanation: string;
  created_at: string;
};

/** Supabase `weekly_reports` table row */
export type WeeklyReport = {
  id: string;
  user_id: string;
  summary: string;
  best_insight: string;
  theme: string;
  next_surah: string;
  action_step: string;
  created_at: string;
};

/** Supabase `claude_api_calls` table row */
export type ClaudeApiCall = {
  id: string;
  user_id: string;
  endpoint: string;
  created_at: string;
};

/** Supabase `claude_daily_usage` table row */
export type ClaudeDailyUsage = {
  user_id: string;
  usage_date: string;
  call_count: number;
  updated_at: string;
};

/** Supabase `community_hearts` join row */
export type CommunityHeart = {
  user_id: string;
  post_id: string;
  created_at: string;
};

/** Aggregated user progress (computed or from a view) */
export interface ProgressData {
  total_verses_read: number;
  total_tadabbur_written: number;
  current_streak: number;
  surahs_completed: number[];
  pillar_breakdown: Record<string, number>;
}

// ---------------------------------------------------------------------------
// Supabase Insert / Update helpers (omit auto-generated fields)
// ---------------------------------------------------------------------------

export type UserInsert = {
  id?: string;
  email: string;
  name: string;
  streak?: number;
  mercy_days?: number;
  reading_plan?: ReadingPlan;
  daily_goal?: number;
  preferred_language?: PreferredLanguage;
  created_at?: string;
};

export type UserUpdate = {
  email?: string;
  name?: string;
  streak?: number;
  mercy_days?: number;
  reading_plan?: ReadingPlan;
  daily_goal?: number;
  last_active?: string | null;
  preferred_language?: PreferredLanguage;
  city?: string | null;
  country?: string | null;
};

export type TadabburNoteInsert = {
  id?: string;
  user_id: string;
  surah_num: number;
  ayah_num: number;
  content: string;
  urdu_content?: string | null;
  language?: ReflectionLanguage | null;
  tag: TadabburTag;
  is_shared?: boolean;
  claude_response?: string | null;
  created_at?: string;
};

export type TadabburNoteUpdate = {
  surah_num?: number;
  ayah_num?: number;
  content?: string;
  urdu_content?: string | null;
  language?: ReflectionLanguage | null;
  tag?: TadabburTag;
  is_shared?: boolean;
  claude_response?: string | null;
};

export type CrossReferenceInsert = {
  id?: string;
  source_surah: number;
  source_ayah: number;
  related_surah: number;
  related_ayah: number;
  concept: string;
  explanation: string;
  connection_type?: CrossReferenceConnectionType;
  created_at?: string;
};

export type CrossReferenceUpdate = {
  source_surah?: number;
  source_ayah?: number;
  related_surah?: number;
  related_ayah?: number;
  concept?: string;
  explanation?: string;
  connection_type?: CrossReferenceConnectionType;
};

export type BookmarkInsert = {
  id?: string;
  user_id: string;
  surah_num: number;
  ayah_num: number;
  note?: string | null;
  created_at?: string;
};

export type BookmarkUpdate = {
  surah_num?: number;
  ayah_num?: number;
  note?: string;
};

export type CommunityFeedInsert = {
  id?: string;
  tadabbur_id: string;
  surah_num: number;
  ayah_num: number;
  content_preview: string;
  urdu_content?: string | null;
  language?: ReflectionLanguage | null;
  hearts_count?: number;
  tag?: string | null;
  is_approved?: boolean;
  created_at?: string;
};

export type CommunityFeedUpdate = {
  tadabbur_id?: string;
  surah_num?: number;
  ayah_num?: number;
  content_preview?: string;
  urdu_content?: string | null;
  language?: ReflectionLanguage | null;
  hearts_count?: number;
  tag?: string | null;
  is_approved?: boolean;
};

export type VerseReadInsert = {
  id?: string;
  user_id: string;
  surah_num: number;
  ayah_num: number;
  read_at?: string;
};

export type VerseReadUpdate = {
  surah_num?: number;
  ayah_num?: number;
  read_at?: string;
};

export type VocabularyInsert = {
  id?: string;
  user_id: string;
  word: string;
  surah_num: number;
  ayah_num: number;
  position?: number;
  transliteration?: string | null;
  root_letters?: string | null;
  meaning?: string | null;
  urdu_meaning?: string | null;
  created_at?: string;
};

export type VocabularyUpdate = {
  word?: string;
  surah_num?: number;
  ayah_num?: number;
  position?: number;
  transliteration?: string | null;
  root_letters?: string | null;
  meaning?: string | null;
  urdu_meaning?: string | null;
};

export type WordMeaningsInsert = {
  id?: string;
  word: string;
  surah_num: number;
  ayah_num: number;
  meanings_json: import("@/lib/claude").WordMeaningsData;
  created_at?: string;
};

export type WordExplanationInsert = {
  id?: string;
  word: string;
  surah_num: number;
  ayah_num: number;
  explanation: string;
  created_at?: string;
};

export type WeeklyReportInsert = {
  id?: string;
  user_id: string;
  summary: string;
  best_insight: string;
  theme: string;
  next_surah: string;
  action_step: string;
  created_at?: string;
};

export type ClaudeApiCallInsert = {
  id?: string;
  user_id: string;
  endpoint: string;
  created_at?: string;
};

export type ClaudeDailyUsageInsert = {
  user_id: string;
  usage_date?: string;
  call_count?: number;
  updated_at?: string;
};

export type CommunityHeartInsert = {
  user_id: string;
  post_id: string;
  created_at?: string;
};

/** Supabase `tasbeeh` row */
export type Tasbeeh = {
  id: string;
  user_id: string;
  name: string;
  arabic: string | null;
  transliteration: string | null;
  translation: string | null;
  target_count: number;
  current_count: number;
  total_lifetime: number;
  verse_reference: string | null;
  surah_num: number | null;
  ayah_num: number | null;
  category: string;
  is_daily: boolean;
  date: string;
  completed: boolean;
  created_at: string;
};

export type TasbeehInsert = {
  id?: string;
  user_id: string;
  name: string;
  arabic?: string | null;
  transliteration?: string | null;
  translation?: string | null;
  target_count?: number;
  current_count?: number;
  total_lifetime?: number;
  verse_reference?: string | null;
  surah_num?: number | null;
  ayah_num?: number | null;
  category?: string;
  is_daily?: boolean;
  date?: string;
  completed?: boolean;
  created_at?: string;
};

export type TasbeehUpdate = Partial<Omit<TasbeehInsert, "user_id">>;

export type TasbeehLog = {
  id: string;
  user_id: string;
  tasbeeh_id: string;
  count: number;
  date: string;
  created_at: string;
};

export type VerseTasbeeh = {
  id: string;
  surah_num: number;
  ayah_num: number;
  tasbeeh_arabic: string;
  tasbeeh_name: string;
  transliteration: string | null;
  translation: string | null;
  recommended_count: number;
  source: string | null;
  created_at: string;
};

export type VerseTasbeehSuggestion = VerseTasbeeh & {
  why_this_tasbeeh?: string;
};

export type PrayerTrackerStatus = "prayed" | "qaza" | "missed" | "pending";
export type PrayerType = "fard" | "sunnah" | "nafl" | "witr" | "tarawih";

export type NamazTracker = {
  id: string;
  user_id: string;
  prayer_name: string;
  prayer_date: string;
  status: PrayerTrackerStatus;
  prayer_type: PrayerType;
  is_qaza: boolean;
  qaza_for_date: string | null;
  notes: string | null;
  created_at: string;
};

export type QazaDebt = {
  id: string;
  user_id: string;
  prayer_name: string;
  total_missed: number;
  total_made_up: number;
  remaining: number;
  updated_at: string;
};

export type ReadingType = "physical" | "digital" | "both";
export type SurahTrackFrequency = "daily" | "weekly" | "friday";

export type PhysicalReadingLog = {
  id: string;
  user_id: string;
  surah_num: number;
  surah_name: string;
  from_ayah: number;
  to_ayah: number;
  total_ayahs_read: number;
  read_date: string;
  reading_type: ReadingType;
  notes: string | null;
  created_at: string;
};

export type PhysicalReadingLogInsert = {
  id?: string;
  user_id: string;
  surah_num: number;
  surah_name: string;
  from_ayah: number;
  to_ayah: number;
  total_ayahs_read: number;
  read_date?: string;
  reading_type?: ReadingType;
  notes?: string | null;
  created_at?: string;
};

export type DailySurahTracker = {
  id: string;
  user_id: string;
  surah_num: number;
  surah_name: string;
  surah_arabic: string;
  track_date: string;
  is_completed: boolean;
  frequency: SurahTrackFrequency;
  completed_at: string | null;
  streak: number;
  created_at: string;
};

export type DailySurahTrackerInsert = {
  id?: string;
  user_id: string;
  surah_num: number;
  surah_name: string;
  surah_arabic: string;
  track_date?: string;
  is_completed?: boolean;
  frequency?: SurahTrackFrequency;
  completed_at?: string | null;
  streak?: number;
  created_at?: string;
};

export type SurahStreak = {
  id: string;
  user_id: string;
  surah_num: number;
  surah_name: string;
  current_streak: number;
  best_streak: number;
  total_completions: number;
  last_completed: string | null;
  updated_at: string;
};

export type QuranReadingProgress = {
  id: string;
  user_id: string;
  total_ayahs_read: number;
  total_surahs_completed: number;
  reading_streak: number;
  best_streak: number;
  last_read_date: string | null;
  last_surah: number | null;
  last_ayah: number | null;
  updated_at: string;
};

export type DuaCategory = "morning" | "evening" | "sleep" | "waking" | "general";

export type Dua = {
  id: string;
  title: string;
  title_urdu: string | null;
  arabic: string;
  transliteration: string | null;
  translation_english: string | null;
  translation_urdu: string | null;
  category: DuaCategory;
  order_num: number;
  repeat_count: number;
  source: string | null;
  source_urdu: string | null;
  benefits: string | null;
  benefits_urdu: string | null;
  audio_url: string | null;
  created_at: string;
};

export type DuaProgress = {
  id: string;
  user_id: string;
  dua_id: string;
  date: string;
  completed: boolean;
  current_count: number;
  completed_at: string | null;
  created_at: string;
};

export type DuaProgressInsert = {
  id?: string;
  user_id: string;
  dua_id: string;
  date?: string;
  completed?: boolean;
  current_count?: number;
  completed_at?: string | null;
  created_at?: string;
};

export type AdhkarCompletion = {
  id: string;
  user_id: string;
  date: string;
  morning_completed: boolean;
  evening_completed: boolean;
  morning_completed_at: string | null;
  evening_completed_at: string | null;
  created_at: string;
};

export type AdhkarStreaks = {
  id: string;
  user_id: string;
  morning_current_streak: number;
  morning_best_streak: number;
  evening_current_streak: number;
  evening_best_streak: number;
  total_morning_completions: number;
  total_evening_completions: number;
  last_morning_date: string | null;
  last_evening_date: string | null;
  updated_at: string;
};

export type DuaWithProgress = Dua & {
  progress: DuaProgress | null;
};

// ---------------------------------------------------------------------------
// Supabase Database schema (for typed client)
// ---------------------------------------------------------------------------

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      users: {
        Row: User;
        Insert: UserInsert;
        Update: UserUpdate;
        Relationships: [];
      };
      tadabbur_notes: {
        Row: TadabburNote;
        Insert: TadabburNoteInsert;
        Update: TadabburNoteUpdate;
        Relationships: [];
      };
      cross_references: {
        Row: CrossReference;
        Insert: CrossReferenceInsert;
        Update: CrossReferenceUpdate;
        Relationships: [];
      };
      bookmarks: {
        Row: Bookmark;
        Insert: BookmarkInsert;
        Update: BookmarkUpdate;
        Relationships: [];
      };
      community_feed: {
        Row: CommunityFeedPost;
        Insert: CommunityFeedInsert;
        Update: CommunityFeedUpdate;
        Relationships: [];
      };
      verse_reads: {
        Row: VerseRead;
        Insert: VerseReadInsert;
        Update: VerseReadUpdate;
        Relationships: [];
      };
      vocabulary: {
        Row: VocabularyEntry;
        Insert: VocabularyInsert;
        Update: VocabularyUpdate;
        Relationships: [];
      };
      word_meanings: {
        Row: WordMeaningsCache;
        Insert: WordMeaningsInsert;
        Update: Partial<WordMeaningsInsert>;
        Relationships: [];
      };
      word_explanations: {
        Row: WordExplanation;
        Insert: WordExplanationInsert;
        Update: Partial<WordExplanationInsert>;
        Relationships: [];
      };
      weekly_reports: {
        Row: WeeklyReport;
        Insert: WeeklyReportInsert;
        Update: Partial<WeeklyReportInsert>;
        Relationships: [];
      };
      claude_api_calls: {
        Row: ClaudeApiCall;
        Insert: ClaudeApiCallInsert;
        Update: Partial<ClaudeApiCallInsert>;
        Relationships: [];
      };
      claude_daily_usage: {
        Row: ClaudeDailyUsage;
        Insert: ClaudeDailyUsageInsert;
        Update: Partial<ClaudeDailyUsageInsert>;
        Relationships: [];
      };
      community_hearts: {
        Row: CommunityHeart;
        Insert: CommunityHeartInsert;
        Update: Partial<CommunityHeartInsert>;
        Relationships: [];
      };
      tasbeeh: {
        Row: Tasbeeh;
        Insert: TasbeehInsert;
        Update: TasbeehUpdate;
        Relationships: [];
      };
      tasbeeh_log: {
        Row: TasbeehLog;
        Insert: {
          id?: string;
          user_id: string;
          tasbeeh_id: string;
          count?: number;
          date?: string;
          created_at?: string;
        };
        Update: Partial<TasbeehLog>;
        Relationships: [];
      };
      verse_tasbeeh: {
        Row: VerseTasbeeh;
        Insert: Omit<VerseTasbeeh, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<VerseTasbeeh>;
        Relationships: [];
      };
      namaz_tracker: {
        Row: NamazTracker;
        Insert: {
          id?: string;
          user_id: string;
          prayer_name: string;
          prayer_date?: string;
          status?: PrayerTrackerStatus;
          prayer_type?: PrayerType;
          is_qaza?: boolean;
          qaza_for_date?: string | null;
          notes?: string | null;
          created_at?: string;
        };
        Update: Partial<NamazTracker>;
        Relationships: [];
      };
      qaza_debt: {
        Row: QazaDebt;
        Insert: {
          id?: string;
          user_id: string;
          prayer_name: string;
          total_missed?: number;
          total_made_up?: number;
          remaining?: number;
          updated_at?: string;
        };
        Update: Partial<QazaDebt>;
        Relationships: [];
      };
      physical_reading_log: {
        Row: PhysicalReadingLog;
        Insert: PhysicalReadingLogInsert;
        Update: Partial<PhysicalReadingLogInsert>;
        Relationships: [];
      };
      daily_surah_tracker: {
        Row: DailySurahTracker;
        Insert: DailySurahTrackerInsert;
        Update: Partial<DailySurahTrackerInsert>;
        Relationships: [];
      };
      surah_streaks: {
        Row: SurahStreak;
        Insert: {
          id?: string;
          user_id: string;
          surah_num: number;
          surah_name: string;
          current_streak?: number;
          best_streak?: number;
          total_completions?: number;
          last_completed?: string | null;
          updated_at?: string;
        };
        Update: Partial<SurahStreak>;
        Relationships: [];
      };
      quran_reading_progress: {
        Row: QuranReadingProgress;
        Insert: {
          id?: string;
          user_id: string;
          total_ayahs_read?: number;
          total_surahs_completed?: number;
          reading_streak?: number;
          best_streak?: number;
          last_read_date?: string | null;
          last_surah?: number | null;
          last_ayah?: number | null;
          updated_at?: string;
        };
        Update: Partial<QuranReadingProgress>;
        Relationships: [];
      };
      duas: {
        Row: Dua;
        Insert: Omit<Dua, "id" | "created_at"> & {
          id?: string;
          created_at?: string;
        };
        Update: Partial<Dua>;
        Relationships: [];
      };
      dua_progress: {
        Row: DuaProgress;
        Insert: DuaProgressInsert;
        Update: Partial<DuaProgressInsert>;
        Relationships: [];
      };
      adhkar_completion: {
        Row: AdhkarCompletion;
        Insert: {
          id?: string;
          user_id: string;
          date?: string;
          morning_completed?: boolean;
          evening_completed?: boolean;
          morning_completed_at?: string | null;
          evening_completed_at?: string | null;
          created_at?: string;
        };
        Update: Partial<AdhkarCompletion>;
        Relationships: [];
      };
      adhkar_streaks: {
        Row: AdhkarStreaks;
        Insert: {
          id?: string;
          user_id: string;
          morning_current_streak?: number;
          morning_best_streak?: number;
          evening_current_streak?: number;
          evening_best_streak?: number;
          total_morning_completions?: number;
          total_evening_completions?: number;
          last_morning_date?: string | null;
          last_evening_date?: string | null;
          updated_at?: string;
        };
        Update: Partial<AdhkarStreaks>;
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_claude_quota: {
        Args: { p_endpoint: string; p_daily_limit: number | null };
        Returns: Json;
      };
      toggle_community_heart: {
        Args: { p_post_id: string };
        Returns: Json;
      };
    };
    Enums: {
      reading_plan: ReadingPlan;
      tadabbur_tag: TadabburTag;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};
