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
  text: string;
  translation: string;
  urdu_translation: string;
  urdu_font: string;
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
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_claude_quota: {
        Args: { p_endpoint: string; p_daily_limit: number | null };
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
