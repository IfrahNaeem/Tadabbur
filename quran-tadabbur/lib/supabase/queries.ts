import type { User as AuthUser } from "@supabase/supabase-js";
import type {
  Bookmark,
  CommunityFeedPost,
  CrossReference,
  CrossReferenceInsert,
  ProgressData,
  TadabburNote,
  TadabburNoteUpdate,
  TadabburTag,
  User,
  UserUpdate,
  VocabularyEntry,
  WeeklyReport,
  WeeklyReportInsert,
} from "@/types";
import type { TypedSupabaseClient } from "./browser";
import { COMMUNITY_PAGE_SIZE } from "./env";

// ---------------------------------------------------------------------------
// Response types
// ---------------------------------------------------------------------------

export class SupabaseAppError extends Error {
  constructor(
    message: string,
    public readonly code?: string
  ) {
    super(message);
    this.name = "SupabaseAppError";
  }
}

export type ActionResult<T> =
  | { data: T; error: null }
  | { data: null; error: SupabaseAppError };

export type PaginatedFeed = {
  posts: CommunityFeedPost[];
  page: number;
  pageSize: number;
  hasMore: boolean;
};

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function unwrap<T>(
  data: T | null,
  error: { message: string; code?: string } | null,
  fallbackMessage: string
): T {
  if (error) {
    throw new SupabaseAppError(error.message, error.code);
  }
  if (data === null || data === undefined) {
    throw new SupabaseAppError(fallbackMessage);
  }
  return data;
}

function toActionResult<T>(fn: () => Promise<T>): Promise<ActionResult<T>> {
  return fn()
    .then((data) => ({ data, error: null }))
    .catch((err: unknown) => ({
      data: null,
      error:
        err instanceof SupabaseAppError
          ? err
          : new SupabaseAppError(err instanceof Error ? err.message : "Unknown error"),
    }));
}

function todayDateString(): string {
  return new Date().toISOString().split("T")[0];
}

function yesterdayDateString(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split("T")[0];
}

function previewContent(content: string, maxLength = 200): string {
  if (content.length <= maxLength) return content;
  return `${content.slice(0, maxLength).trim()}…`;
}

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

export async function signInWithMagicLink(
  supabase: TypedSupabaseClient,
  email: string
): Promise<ActionResult<{ message: string }>> {
  return toActionResult(async () => {
    const redirectTo = `${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/auth/callback?next=/dashboard`;

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: redirectTo },
    });

    if (error) throw new SupabaseAppError(error.message, error.code);

    return { message: "Magic link sent. Check your email." };
  });
}

export async function signOut(supabase: TypedSupabaseClient): Promise<ActionResult<null>> {
  return toActionResult(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw new SupabaseAppError(error.message, error.code);
    return null;
  });
}

function isMissingAuthSession(error: { message?: string; name?: string }): boolean {
  return (
    error.message === "Auth session missing!" ||
    error.name === "AuthSessionMissingError"
  );
}

export async function getCurrentUser(
  supabase: TypedSupabaseClient
): Promise<AuthUser | null> {
  const { data, error } = await supabase.auth.getUser();

  if (error) {
    if (isMissingAuthSession(error)) return null;
    throw new SupabaseAppError(error.message, error.code);
  }

  return data.user;
}

export async function getUserProfile(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<User> {
  const { data, error } = await supabase
    .from("users")
    .select("*")
    .eq("id", userId)
    .single();

  return unwrap(data, error, "User profile not found");
}

export async function updateUserProfile(
  supabase: TypedSupabaseClient,
  userId: string,
  updates: UserUpdate
): Promise<User> {
  const { data, error } = await supabase
    .from("users")
    .update(updates)
    .eq("id", userId)
    .select()
    .single();

  return unwrap(data, error, "Failed to update profile");
}

// ---------------------------------------------------------------------------
// Tadabbur notes
// ---------------------------------------------------------------------------

export type CreateNoteInput = Omit<TadabburNote, "id" | "created_at" | "updated_at">;

export async function createNote(
  supabase: TypedSupabaseClient,
  note: CreateNoteInput
): Promise<TadabburNote> {
  const { data, error } = await supabase
    .from("tadabbur_notes")
    .insert(note)
    .select()
    .single();

  return unwrap(data, error, "Failed to create tadabbur note");
}

export async function getNotesByVerse(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number
): Promise<TadabburNote[]> {
  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("user_id", userId)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getAllNotesByUser(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<TadabburNote[]> {
  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getNotesBySurah(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number
): Promise<TadabburNote[]> {
  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("user_id", userId)
    .eq("surah_num", surahNum)
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function updateNote(
  supabase: TypedSupabaseClient,
  id: string,
  updates: TadabburNoteUpdate,
  userId?: string
): Promise<TadabburNote> {
  let query = supabase.from("tadabbur_notes").update(updates).eq("id", id);
  if (userId) query = query.eq("user_id", userId);

  const { data, error } = await query.select().single();

  return unwrap(data, error, "Failed to update tadabbur note");
}

export async function deleteNote(
  supabase: TypedSupabaseClient,
  id: string,
  userId?: string
): Promise<void> {
  await removeFromCommunityFeed(supabase, id);

  let query = supabase.from("tadabbur_notes").delete().eq("id", id);
  if (userId) query = query.eq("user_id", userId);

  const { error } = await query;
  if (error) throw new SupabaseAppError(error.message, error.code);
}

export async function shareNote(
  supabase: TypedSupabaseClient,
  id: string
): Promise<TadabburNote> {
  const { error: fetchError } = await supabase
    .from("tadabbur_notes")
    .select("id")
    .eq("id", id)
    .single();

  if (fetchError) throw new SupabaseAppError(fetchError.message, fetchError.code);

  const { data: updated, error: updateError } = await supabase
    .from("tadabbur_notes")
    .update({ is_shared: true })
    .eq("id", id)
    .select()
    .single();

  const shared = unwrap(updated, updateError, "Failed to share note");

  await submitToCommunityFeed(supabase, shared);

  return shared;
}

export async function unshareNote(
  supabase: TypedSupabaseClient,
  id: string,
  userId: string
): Promise<TadabburNote> {
  const { data: updated, error: updateError } = await supabase
    .from("tadabbur_notes")
    .update({ is_shared: false })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  const note = unwrap(updated, updateError, "Failed to unshare note");
  await removeFromCommunityFeed(supabase, id);
  return note;
}

export async function toggleNoteSharing(
  supabase: TypedSupabaseClient,
  userId: string,
  noteId: string
): Promise<TadabburNote> {
  const { data: note, error: fetchError } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("id", noteId)
    .eq("user_id", userId)
    .single();

  if (fetchError || !note) {
    throw new SupabaseAppError(fetchError?.message ?? "Note not found", fetchError?.code);
  }

  if (note.is_shared) {
    return unshareNote(supabase, noteId, userId);
  }

  return shareNoteForUser(supabase, noteId, userId);
}

async function shareNoteForUser(
  supabase: TypedSupabaseClient,
  id: string,
  userId: string
): Promise<TadabburNote> {
  const { data: updated, error: updateError } = await supabase
    .from("tadabbur_notes")
    .update({ is_shared: true })
    .eq("id", id)
    .eq("user_id", userId)
    .select()
    .single();

  const shared = unwrap(updated, updateError, "Failed to share note");
  await submitToCommunityFeed(supabase, shared);
  return shared;
}

export type SaveTadabburInput = {
  userId: string;
  surahNum: number;
  ayahNum: number;
  content: string;
  urduContent?: string | null;
  language?: import("@/types").ReflectionLanguage;
  tag: import("@/types").TadabburTag;
  isShared: boolean;
  claudeResponse?: string | null;
  noteId?: string;
  wasShared?: boolean;
};

function feedFieldsFromNote(note: TadabburNote) {
  const lang = note.language ?? "english";
  if (lang === "urdu") {
    const urdu = note.urdu_content ?? note.content;
    return {
      content_preview: previewContent(urdu),
      urdu_content: previewContent(urdu),
      language: lang,
    };
  }
  if (lang === "both") {
    return {
      content_preview: previewContent(note.content),
      urdu_content: note.urdu_content ? previewContent(note.urdu_content) : null,
      language: lang,
    };
  }
  return {
    content_preview: previewContent(note.content),
    urdu_content: null,
    language: "english" as const,
  };
}

async function removeFromCommunityFeed(
  supabase: TypedSupabaseClient,
  tadabburId: string
): Promise<void> {
  const { error } = await supabase
    .from("community_feed")
    .delete()
    .eq("tadabbur_id", tadabburId);

  if (error) throw new SupabaseAppError(error.message, error.code);
}

async function submitToCommunityFeed(
  supabase: TypedSupabaseClient,
  note: TadabburNote
): Promise<void> {
  const { data: existing } = await supabase
    .from("community_feed")
    .select("id")
    .eq("tadabbur_id", note.id)
    .maybeSingle();

  if (existing) {
    await syncCommunityFeedFromNote(supabase, note);
    return;
  }

  const { error } = await supabase.from("community_feed").insert({
    tadabbur_id: note.id,
    surah_num: note.surah_num,
    ayah_num: note.ayah_num,
    ...feedFieldsFromNote(note),
    tag: note.tag,
    hearts_count: 0,
    is_approved: true,
  });

  if (error) throw new SupabaseAppError(error.message, error.code);
}

async function syncCommunityFeedFromNote(
  supabase: TypedSupabaseClient,
  note: TadabburNote
): Promise<void> {
  const { error } = await supabase
    .from("community_feed")
    .update({
      ...feedFieldsFromNote(note),
      tag: note.tag,
      surah_num: note.surah_num,
      ayah_num: note.ayah_num,
    })
    .eq("tadabbur_id", note.id);

  if (error) throw new SupabaseAppError(error.message, error.code);
}

export async function saveTadabburReflection(
  supabase: TypedSupabaseClient,
  input: SaveTadabburInput
): Promise<TadabburNote> {
  const payload: TadabburNoteUpdate = {
    content: input.content,
    urdu_content: input.urduContent ?? null,
    language: input.language ?? "english",
    tag: input.tag,
    is_shared: input.isShared,
    claude_response: input.claudeResponse ?? null,
  };

  let note: TadabburNote;

  if (input.noteId) {
    note = await updateNote(supabase, input.noteId, payload, input.userId);
  } else {
    note = await createNote(supabase, {
      user_id: input.userId,
      surah_num: input.surahNum,
      ayah_num: input.ayahNum,
      content: input.content,
      urdu_content: input.urduContent ?? null,
      language: input.language ?? "english",
      tag: input.tag,
      is_shared: input.isShared,
      claude_response: input.claudeResponse ?? null,
    });
  }

  await updateStreak(supabase, input.userId);

  if (input.isShared) {
    if (!input.wasShared) {
      await submitToCommunityFeed(supabase, note);
    } else if (input.noteId) {
      await syncCommunityFeedFromNote(supabase, note);
    }
  } else if (input.wasShared) {
    await removeFromCommunityFeed(supabase, note.id);
  }

  return note;
}

// ---------------------------------------------------------------------------
// Cross-references cache
// ---------------------------------------------------------------------------

export async function getCachedCrossReferences(
  supabase: TypedSupabaseClient,
  sourceSurah: number,
  sourceAyah: number
): Promise<CrossReference[]> {
  const { data, error } = await supabase
    .from("cross_references")
    .select("*")
    .eq("source_surah", sourceSurah)
    .eq("source_ayah", sourceAyah)
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function saveCrossReferences(
  supabase: TypedSupabaseClient,
  refs: CrossReferenceInsert[]
): Promise<CrossReference[]> {
  if (refs.length === 0) return [];

  const { data, error } = await supabase
    .from("cross_references")
    .insert(refs)
    .select();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function deleteCrossReferencesForSource(
  supabase: TypedSupabaseClient,
  sourceSurah: number,
  sourceAyah: number
): Promise<void> {
  const { error } = await supabase
    .from("cross_references")
    .delete()
    .eq("source_surah", sourceSurah)
    .eq("source_ayah", sourceAyah);

  if (error) throw new SupabaseAppError(error.message, error.code);
}

// ---------------------------------------------------------------------------
// Bookmarks
// ---------------------------------------------------------------------------

export async function addBookmark(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number,
  note?: string
): Promise<Bookmark> {
  const { data, error } = await supabase
    .from("bookmarks")
    .upsert(
      { user_id: userId, surah_num: surahNum, ayah_num: ayahNum, note: note ?? null },
      { onConflict: "user_id,surah_num,ayah_num" }
    )
    .select()
    .single();

  return unwrap(data, error, "Failed to add bookmark");
}

export async function removeBookmark(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number
): Promise<void> {
  const { error } = await supabase
    .from("bookmarks")
    .delete()
    .eq("user_id", userId)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum);

  if (error) throw new SupabaseAppError(error.message, error.code);
}

export async function getBookmarks(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<Bookmark[]> {
  const { data, error } = await supabase
    .from("bookmarks")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function isBookmarked(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number
): Promise<boolean> {
  const { data, error } = await supabase
    .from("bookmarks")
    .select("id")
    .eq("user_id", userId)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data !== null;
}

export async function getBookmarksBySurah(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number
): Promise<Bookmark[]> {
  const { data, error } = await supabase
    .from("bookmarks")
    .select("*")
    .eq("user_id", userId)
    .eq("surah_num", surahNum);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getReadAyahsBySurah(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number
): Promise<number[]> {
  const { data, error } = await supabase
    .from("verse_reads")
    .select("ayah_num")
    .eq("user_id", userId)
    .eq("surah_num", surahNum);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return (data ?? []).map((r) => r.ayah_num);
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export async function updateStreak(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<User> {
  const profile = await getUserProfile(supabase, userId);
  const today = todayDateString();
  const yesterday = yesterdayDateString();

  let newStreak = profile.streak;

  if (!profile.last_active) {
    newStreak = 1;
  } else if (profile.last_active === today) {
    newStreak = profile.streak || 1;
  } else if (profile.last_active === yesterday) {
    newStreak = (profile.streak || 0) + 1;
  } else {
    const lastActive = new Date(profile.last_active);
    const todayDate = new Date(today);
    const diffDays = Math.floor(
      (todayDate.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (diffDays <= profile.mercy_days + 1) {
      newStreak = (profile.streak || 0) + 1;
    } else {
      newStreak = 1;
    }
  }

  const { data, error } = await supabase
    .from("users")
    .update({ streak: newStreak, last_active: today })
    .eq("id", userId)
    .select()
    .single();

  return unwrap(data, error, "Failed to update streak");
}

export async function getProgress(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<ProgressData> {
  const [profile, notesResult, readsResult] = await Promise.all([
    getUserProfile(supabase, userId),
    supabase.from("tadabbur_notes").select("tag, surah_num, ayah_num").eq("user_id", userId),
    supabase.from("verse_reads").select("surah_num, ayah_num").eq("user_id", userId),
  ]);

  if (notesResult.error) {
    throw new SupabaseAppError(notesResult.error.message, notesResult.error.code);
  }

  const notes = notesResult.data ?? [];
  const reads = readsResult.error ? [] : readsResult.data ?? [];

  const pillarBreakdown = notes.reduce<Record<string, number>>((acc, note) => {
    const tag = note.tag as TadabburTag;
    acc[tag] = (acc[tag] ?? 0) + 1;
    return acc;
  }, {});

  const surahAyahCounts = notes.reduce<Record<number, Set<number>>>((acc, note) => {
    if (!acc[note.surah_num]) acc[note.surah_num] = new Set();
    acc[note.surah_num].add(note.ayah_num);
    return acc;
  }, {});

  const surahsWithNotes = Object.keys(surahAyahCounts).map(Number);

  return {
    total_verses_read: reads.length,
    total_tadabbur_written: notes.length,
    current_streak: profile.streak,
    surahs_completed: surahsWithNotes,
    pillar_breakdown: pillarBreakdown,
  };
}

export async function markVerseRead(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number
): Promise<void> {
  const { error: readError } = await supabase.from("verse_reads").upsert(
    { user_id: userId, surah_num: surahNum, ayah_num: ayahNum },
    { onConflict: "user_id,surah_num,ayah_num" }
  );

  if (readError) throw new SupabaseAppError(readError.message, readError.code);

  await updateStreak(supabase, userId);
}

// ---------------------------------------------------------------------------
// Community feed
// ---------------------------------------------------------------------------

export async function getCommunityFeed(
  supabase: TypedSupabaseClient,
  page: number,
  tag?: string
): Promise<PaginatedFeed> {
  const safePage = Math.max(1, page);
  const from = (safePage - 1) * COMMUNITY_PAGE_SIZE;
  const to = from + COMMUNITY_PAGE_SIZE - 1;

  let query = supabase
    .from("community_feed")
    .select("*", { count: "exact" })
    .eq("is_approved", true)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (tag) {
    query = query.eq("tag", tag);
  }

  const { data, error, count } = await query;

  if (error) throw new SupabaseAppError(error.message, error.code);

  const total = count ?? 0;

  return {
    posts: data ?? [],
    page: safePage,
    pageSize: COMMUNITY_PAGE_SIZE,
    hasMore: from + COMMUNITY_PAGE_SIZE < total,
  };
}

export async function heartPost(
  supabase: TypedSupabaseClient,
  postId: string
): Promise<CommunityFeedPost> {
  const { data: existing, error: fetchError } = await supabase
    .from("community_feed")
    .select("*")
    .eq("id", postId)
    .single();

  const post = unwrap(existing, fetchError, "Community post not found");

  const { data, error } = await supabase
    .from("community_feed")
    .update({ hearts_count: post.hearts_count + 1 })
    .eq("id", postId)
    .select()
    .single();

  return unwrap(data, error, "Failed to heart post");
}

export async function getCommunityReflectingTodayCount(
  supabase: TypedSupabaseClient
): Promise<number> {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const { count, error } = await supabase
    .from("community_feed")
    .select("*", { count: "exact", head: true })
    .eq("is_approved", true)
    .gte("created_at", startOfDay.toISOString());

  if (error) throw new SupabaseAppError(error.message, error.code);
  return count ?? 0;
}

export async function getUserHeartedPostIds(
  supabase: TypedSupabaseClient,
  userId: string,
  postIds?: string[]
): Promise<string[]> {
  let query = supabase
    .from("community_hearts")
    .select("post_id")
    .eq("user_id", userId);

  if (postIds?.length) {
    query = query.in("post_id", postIds);
  }

  const { data, error } = await query;
  if (error) throw new SupabaseAppError(error.message, error.code);
  return (data ?? []).map((row) => row.post_id);
}

export async function togglePostHeart(
  supabase: TypedSupabaseClient,
  userId: string,
  postId: string
): Promise<{ post: CommunityFeedPost; hearted: boolean }> {
  const { data: existingHeart, error: heartError } = await supabase
    .from("community_hearts")
    .select("post_id")
    .eq("user_id", userId)
    .eq("post_id", postId)
    .maybeSingle();

  if (heartError) throw new SupabaseAppError(heartError.message, heartError.code);

  const { data: existingPost, error: fetchError } = await supabase
    .from("community_feed")
    .select("*")
    .eq("id", postId)
    .eq("is_approved", true)
    .single();

  const post = unwrap(existingPost, fetchError, "Community post not found");

  if (existingHeart) {
    const { error: deleteError } = await supabase
      .from("community_hearts")
      .delete()
      .eq("user_id", userId)
      .eq("post_id", postId);

    if (deleteError) throw new SupabaseAppError(deleteError.message, deleteError.code);

    const newCount = Math.max(0, post.hearts_count - 1);
    const { data, error } = await supabase
      .from("community_feed")
      .update({ hearts_count: newCount })
      .eq("id", postId)
      .select()
      .single();

    return { post: unwrap(data, error, "Failed to update heart count"), hearted: false };
  }

  const { error: insertError } = await supabase
    .from("community_hearts")
    .insert({ user_id: userId, post_id: postId });

  if (insertError) throw new SupabaseAppError(insertError.message, insertError.code);

  const { data, error } = await supabase
    .from("community_feed")
    .update({ hearts_count: post.hearts_count + 1 })
    .eq("id", postId)
    .select()
    .single();

  return { post: unwrap(data, error, "Failed to update heart count"), hearted: true };
}

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

export type SaveVocabularyInput = {
  userId: string;
  word: string;
  surahNum: number;
  ayahNum: number;
  position: number;
  transliteration?: string;
  rootLetters?: string;
  meaning?: string;
  urduMeaning?: string;
};

function isMissingColumnError(
  error: { code?: string; message?: string },
  column: string
): boolean {
  const msg = (error.message ?? "").toLowerCase();
  const col = column.toLowerCase();
  return (
    error.code === "PGRST204" ||
    (msg.includes("schema cache") && msg.includes(col)) ||
    (msg.includes("could not find") && msg.includes(col))
  );
}

export async function saveVocabulary(
  supabase: TypedSupabaseClient,
  input: SaveVocabularyInput
): Promise<VocabularyEntry> {
  const baseRow = {
    user_id: input.userId,
    word: input.word,
    surah_num: input.surahNum,
    ayah_num: input.ayahNum,
    position: input.position,
    transliteration: input.transliteration ?? null,
    root_letters: input.rootLetters ?? null,
    meaning: input.meaning ?? null,
  };

  const upsertOptions = {
    onConflict: "user_id,word,surah_num,ayah_num,position" as const,
  };

  let { data, error } = await supabase
    .from("vocabulary")
    .upsert(
      {
        ...baseRow,
        urdu_meaning: input.urduMeaning ?? null,
      },
      upsertOptions
    )
    .select()
    .single();

  if (error && isMissingColumnError(error, "urdu_meaning")) {
    ({ data, error } = await supabase
      .from("vocabulary")
      .upsert(baseRow, upsertOptions)
      .select()
      .single());
  }

  return unwrap(data, error, "Failed to save vocabulary");
}

export async function getVocabulary(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<VocabularyEntry[]> {
  const { data, error } = await supabase
    .from("vocabulary")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function isWordSaved(
  supabase: TypedSupabaseClient,
  userId: string,
  word: string,
  surahNum: number,
  ayahNum: number,
  position: number
): Promise<boolean> {
  const { data, error } = await supabase
    .from("vocabulary")
    .select("id")
    .eq("user_id", userId)
    .eq("word", word)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .eq("position", position)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data !== null;
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

export async function getRecentNotes(
  supabase: TypedSupabaseClient,
  userId: string,
  limit = 3
): Promise<TadabburNote[]> {
  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getLastReadVerse(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<{ surah: number; ayah: number } | null> {
  const { data, error } = await supabase
    .from("verse_reads")
    .select("surah_num, ayah_num")
    .eq("user_id", userId)
    .order("read_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  if (!data) return null;
  return { surah: data.surah_num, ayah: data.ayah_num };
}

export async function hasReflectedOnVerseToday(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number
): Promise<boolean> {
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("id")
    .eq("user_id", userId)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .gte("created_at", todayStart.toISOString())
    .limit(1);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return (data?.length ?? 0) > 0;
}

export async function getSurahActivity(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<{ readSurahs: number[]; tadabburSurahs: number[] }> {
  const [readsResult, notesResult] = await Promise.all([
    supabase.from("verse_reads").select("surah_num").eq("user_id", userId),
    supabase.from("tadabbur_notes").select("surah_num").eq("user_id", userId),
  ]);

  if (readsResult.error) {
    throw new SupabaseAppError(readsResult.error.message, readsResult.error.code);
  }
  if (notesResult.error) {
    throw new SupabaseAppError(notesResult.error.message, notesResult.error.code);
  }

  const readSurahs = Array.from(
    new Set((readsResult.data ?? []).map((r) => r.surah_num))
  );
  const tadabburSurahs = Array.from(
    new Set((notesResult.data ?? []).map((n) => n.surah_num))
  );

  return { readSurahs, tadabburSurahs };
}

export async function getVerseReadCount(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<number> {
  const { count, error } = await supabase
    .from("verse_reads")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return count ?? 0;
}

/** Unique ayahs read per surah — `{ [surahNum]: count }`. */
export async function getSurahReadProgress(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<Record<number, number>> {
  const { data, error } = await supabase
    .from("verse_reads")
    .select("surah_num, ayah_num")
    .eq("user_id", userId);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const ayahsBySurah: Record<number, number[]> = {};

  for (const row of data ?? []) {
    if (!ayahsBySurah[row.surah_num]) {
      ayahsBySurah[row.surah_num] = [];
    }
    if (!ayahsBySurah[row.surah_num].includes(row.ayah_num)) {
      ayahsBySurah[row.surah_num].push(row.ayah_num);
    }
  }

  const progress: Record<number, number> = {};
  for (const [surah, ayahs] of Object.entries(ayahsBySurah)) {
    progress[Number(surah)] = ayahs.length;
  }

  return progress;
}

/** Unique ayahs with tadabbur per surah. */
export async function getSurahTadabburProgress(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<Record<number, number>> {
  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("surah_num, ayah_num")
    .eq("user_id", userId);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const ayahsBySurah: Record<number, Set<number>> = {};

  for (const row of data ?? []) {
    if (!ayahsBySurah[row.surah_num]) {
      ayahsBySurah[row.surah_num] = new Set();
    }
    ayahsBySurah[row.surah_num].add(row.ayah_num);
  }

  const progress: Record<number, number> = {};
  for (const [surah, ayahs] of Object.entries(ayahsBySurah)) {
    progress[Number(surah)] = ayahs.size;
  }

  return progress;
}

export async function getTadabburNoteCount(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<number> {
  const { count, error } = await supabase
    .from("tadabbur_notes")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return count ?? 0;
}

export async function getUserActivityTimestamps(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<{ readDates: string[]; tadabburDates: string[] }> {
  const [readsResult, notesResult] = await Promise.all([
    supabase.from("verse_reads").select("read_at").eq("user_id", userId),
    supabase.from("tadabbur_notes").select("created_at").eq("user_id", userId),
  ]);

  if (readsResult.error) {
    throw new SupabaseAppError(readsResult.error.message, readsResult.error.code);
  }
  if (notesResult.error) {
    throw new SupabaseAppError(notesResult.error.message, notesResult.error.code);
  }

  return {
    readDates: (readsResult.data ?? []).map((row) => row.read_at),
    tadabburDates: (notesResult.data ?? []).map((row) => row.created_at),
  };
}

export async function getLatestWeeklyReport(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<WeeklyReport | null> {
  const { data, error } = await supabase
    .from("weekly_reports")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data;
}

// ---------------------------------------------------------------------------
// Word explanation cache
// ---------------------------------------------------------------------------

export async function getCachedWordExplanation(
  supabase: TypedSupabaseClient,
  word: string,
  surahNum: number,
  ayahNum: number
): Promise<string | null> {
  const { data, error } = await supabase
    .from("word_explanations")
    .select("explanation")
    .eq("word", word)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data?.explanation ?? null;
}

export async function saveWordExplanation(
  supabase: TypedSupabaseClient,
  word: string,
  surahNum: number,
  ayahNum: number,
  explanation: string
): Promise<void> {
  const { error } = await supabase.from("word_explanations").upsert(
    { word, surah_num: surahNum, ayah_num: ayahNum, explanation },
    { onConflict: "word,surah_num,ayah_num" }
  );

  if (error) throw new SupabaseAppError(error.message, error.code);
}

// ---------------------------------------------------------------------------
// Word meanings cache (full JSON)
// ---------------------------------------------------------------------------

export async function getCachedWordMeanings(
  supabase: TypedSupabaseClient,
  word: string,
  surahNum: number,
  ayahNum: number
): Promise<import("@/lib/claude").WordMeaningsData | null> {
  const { data, error } = await supabase
    .from("word_meanings")
    .select("meanings_json")
    .eq("word", word)
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return (data?.meanings_json as import("@/lib/claude").WordMeaningsData | null) ?? null;
}

export async function saveWordMeanings(
  supabase: TypedSupabaseClient,
  word: string,
  surahNum: number,
  ayahNum: number,
  meanings: import("@/lib/claude").WordMeaningsData
): Promise<void> {
  const { error } = await supabase.from("word_meanings").upsert(
    { word, surah_num: surahNum, ayah_num: ayahNum, meanings_json: meanings },
    { onConflict: "word,surah_num,ayah_num" }
  );

  if (error) throw new SupabaseAppError(error.message, error.code);
}

// ---------------------------------------------------------------------------
// Weekly reports
// ---------------------------------------------------------------------------

export async function getNotesFromLast7Days(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<TadabburNote[]> {
  const since = new Date();
  since.setDate(since.getDate() - 7);

  const { data, error } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("user_id", userId)
    .gte("created_at", since.toISOString())
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function saveWeeklyReport(
  supabase: TypedSupabaseClient,
  report: WeeklyReportInsert
): Promise<WeeklyReport> {
  const { data, error } = await supabase
    .from("weekly_reports")
    .insert(report)
    .select()
    .single();

  return unwrap(data, error, "Failed to save weekly report");
}

/** Persists Claude's tadabbur insight onto an existing or new note. */
export async function saveTadabburClaudeResponse(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  ayahNum: number,
  userNote: string,
  claudeResponse: string
): Promise<TadabburNote> {
  const trimmed = userNote.trim();
  const notes = await getNotesByVerse(supabase, userId, surahNum, ayahNum);
  const matching = notes.find((n) => n.content === trimmed);
  const target = matching ?? notes[0];

  if (target) {
    return updateNote(supabase, target.id, { claude_response: claudeResponse });
  }

  return createNote(supabase, {
    user_id: userId,
    surah_num: surahNum,
    ayah_num: ayahNum,
    content: trimmed,
    tag: "lesson",
    is_shared: false,
    claude_response: claudeResponse,
  });
}
