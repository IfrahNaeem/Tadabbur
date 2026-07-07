/**
 * Quran Tadabbur — Supabase client & data-access layer
 *
 * Browser (Client Components):
 *   import { createBrowserSupabaseClient, createNote } from "@/lib/supabase";
 *
 * Server (Server Components / Route Handlers):
 *   import { createServerSupabaseClient } from "@/lib/supabase/server";
 *   import { getCurrentUser, getProgress } from "@/lib/supabase";
 */

import { createBrowserSupabaseClient } from "./supabase/browser";
import type { TypedSupabaseClient } from "./supabase/browser";
import * as queries from "./supabase/queries";

// ---------------------------------------------------------------------------
// Client factories
// ---------------------------------------------------------------------------

export { createBrowserSupabaseClient };
export type { TypedSupabaseClient };

/** @deprecated Use createBrowserSupabaseClient */
export const getSupabase = createBrowserSupabaseClient;

// Server client: import { createServerSupabaseClient } from "@/lib/supabase/server"

// ---------------------------------------------------------------------------
// Shared types & errors
// ---------------------------------------------------------------------------

export {
  SupabaseAppError,
  type ActionResult,
  type PaginatedFeed,
  type CreateNoteInput,
} from "./supabase/queries";

// ---------------------------------------------------------------------------
// Auth — browser wrappers (pass custom client as last arg when needed)
// ---------------------------------------------------------------------------

export async function signInWithMagicLink(email: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.signInWithMagicLink(supabase, email);
}

export async function signOut(client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.signOut(supabase);
}

export async function getCurrentUser(client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getCurrentUser(supabase);
}

export async function getUserProfile(userId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getUserProfile(supabase, userId);
}

export async function updateUserProfile(
  userId: string,
  updates: import("@/types").UserUpdate,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.updateUserProfile(supabase, userId, updates);
}

// ---------------------------------------------------------------------------
// Tadabbur notes
// ---------------------------------------------------------------------------

export async function createNote(
  note: queries.CreateNoteInput,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.createNote(supabase, note);
}

export async function getNotesByVerse(
  userId: string,
  surahNum: number,
  ayahNum: number,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getNotesByVerse(supabase, userId, surahNum, ayahNum);
}

export async function getAllNotesByUser(userId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getAllNotesByUser(supabase, userId);
}

export async function updateNote(
  id: string,
  updates: import("@/types").TadabburNoteUpdate,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.updateNote(supabase, id, updates);
}

export async function deleteNote(
  id: string,
  userId?: string,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.deleteNote(supabase, id, userId);
}

export async function shareNote(id: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.shareNote(supabase, id);
}

export async function unshareNote(
  id: string,
  userId: string,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.unshareNote(supabase, id, userId);
}

export async function toggleNoteSharing(
  userId: string,
  noteId: string,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.toggleNoteSharing(supabase, userId, noteId);
}

export async function saveTadabburReflection(
  input: queries.SaveTadabburInput,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.saveTadabburReflection(supabase, input);
}

// ---------------------------------------------------------------------------
// Bookmarks
// ---------------------------------------------------------------------------

export async function addBookmark(
  userId: string,
  surahNum: number,
  ayahNum: number,
  note?: string,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.addBookmark(supabase, userId, surahNum, ayahNum, note);
}

export async function removeBookmark(
  userId: string,
  surahNum: number,
  ayahNum: number,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.removeBookmark(supabase, userId, surahNum, ayahNum);
}

export async function getBookmarks(userId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getBookmarks(supabase, userId);
}

export async function isBookmarked(
  userId: string,
  surahNum: number,
  ayahNum: number,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.isBookmarked(supabase, userId, surahNum, ayahNum);
}

// ---------------------------------------------------------------------------
// Progress
// ---------------------------------------------------------------------------

export async function updateStreak(userId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.updateStreak(supabase, userId);
}

export async function getProgress(userId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getProgress(supabase, userId);
}

export async function markVerseRead(
  userId: string,
  surahNum: number,
  ayahNum: number,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.markVerseRead(supabase, userId, surahNum, ayahNum);
}

// ---------------------------------------------------------------------------
// Community feed
// ---------------------------------------------------------------------------

export async function getCommunityFeed(
  page: number,
  tag?: string,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getCommunityFeed(supabase, page, tag);
}

export async function heartPost(postId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.heartPost(supabase, postId);
}

export async function togglePostHeart(
  userId: string,
  postId: string,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.togglePostHeart(supabase, userId, postId);
}

export async function getUserHeartedPostIds(
  userId: string,
  postIds?: string[],
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getUserHeartedPostIds(supabase, userId, postIds);
}

// ---------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------

export async function saveVocabulary(
  input: queries.SaveVocabularyInput,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.saveVocabulary(supabase, input);
}

export async function getVocabulary(userId: string, client?: TypedSupabaseClient) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.getVocabulary(supabase, userId);
}

export async function isWordSaved(
  userId: string,
  word: string,
  surahNum: number,
  ayahNum: number,
  position: number,
  client?: TypedSupabaseClient
) {
  const supabase = client ?? createBrowserSupabaseClient();
  return queries.isWordSaved(supabase, userId, word, surahNum, ayahNum, position);
}

// ---------------------------------------------------------------------------
// Adhkar / Duas
// ---------------------------------------------------------------------------

export {
  getDuasByCategory,
  getTodaysDuasWithProgress,
  incrementDuaCount,
  setDuaCount,
  markDuaComplete,
  toggleDuaComplete,
  markAllCategoryComplete,
  refreshAdhkarCompletion,
  getAdhkarCompletion,
  getAdhkarSummary,
  ensureAdhkarStreaks,
  getAdhkarHistoryMonth,
  computeMonthlyConsistency,
  type AdhkarDayHistory,
} from "./supabase/duaQueries";

// ---------------------------------------------------------------------------
// Tasbeeh
// ---------------------------------------------------------------------------

export {
  ensureDailyTasbeeh,
  ensureCounterTasbeeh,
  getCustomTasbeeh,
  getTodaysTasbeeh,
  createTasbeeh,
  updateTasbeehProgress,
  resetTasbeehCount,
  syncDailyTasbeehByName,
  getTasbeehLogsLast7Days,
  getTasbeehHistoryMonth,
  computeTasbeehStreak,
  getVerseTasbeehList,
  type DailyLogSummary,
} from "./supabase/tasbeehQueries";

export {
  ensureTodayPrayers,
  processDayRollover,
  updatePrayerStatus,
  getQazaDebt,
  addQazaDebtBulk,
  makeUpQazaPrayer,
  getPrayerHistory30Days,
  getNamazStats,
  getDayPrayers,
  updateUserLocation,
  type DayPrayerSummary,
  type NamazStats,
} from "./supabase/namazQueries";

// ---------------------------------------------------------------------------
// Low-level query module (accepts any Supabase client — use from server.ts)
// ---------------------------------------------------------------------------

export const supabaseQueries = queries;
