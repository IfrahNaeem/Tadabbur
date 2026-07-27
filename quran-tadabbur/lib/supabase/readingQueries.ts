import type { TypedSupabaseClient } from "./browser";
import { SupabaseAppError } from "./queries";
import {
  ayahsInRange,
  buildSurahReadingStats,
  countUniqueAyahs,
  SURAH_AYAH_COUNTS,
  todayDateString,
  TRACKED_SURAHS,
} from "@/lib/reading";
import type {
  DailySurahTracker,
  PhysicalReadingLog,
  PhysicalReadingLogInsert,
  QuranReadingProgress,
  ReadingType,
  Surah,
  SurahStreak,
  SurahTrackFrequency,
} from "@/types";

function unwrap<T>(data: T | null, error: { message: string; code?: string } | null): T {
  if (error) throw new SupabaseAppError(error.message, error.code);
  if (data === null) throw new SupabaseAppError("No data returned");
  return data;
}

export async function ensureReadingProgress(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<QuranReadingProgress> {
  const { data: existing, error } = await supabase
    .from("quran_reading_progress")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  if (existing) return existing;

  const { data: inserted, error: insertError } = await supabase
    .from("quran_reading_progress")
    .insert({ user_id: userId })
    .select("*")
    .single();

  return unwrap(inserted, insertError);
}

export async function getReadingProgress(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<QuranReadingProgress> {
  return ensureReadingProgress(supabase, userId);
}

export async function getSurahStreaks(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<SurahStreak[]> {
  const { data, error } = await supabase
    .from("surah_streaks")
    .select("*")
    .eq("user_id", userId)
    .order("surah_num", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getTodayReadingLogs(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<PhysicalReadingLog[]> {
  const { data, error } = await supabase
    .from("physical_reading_log")
    .select("*")
    .eq("user_id", userId)
    .eq("read_date", date)
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getReadingLogsForDate(
  supabase: TypedSupabaseClient,
  userId: string,
  date: string
): Promise<PhysicalReadingLog[]> {
  const { data, error } = await supabase
    .from("physical_reading_log")
    .select("*")
    .eq("user_id", userId)
    .eq("read_date", date)
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getRecentReadingLogs(
  supabase: TypedSupabaseClient,
  userId: string,
  limit = 30
): Promise<PhysicalReadingLog[]> {
  const { data, error } = await supabase
    .from("physical_reading_log")
    .select("*")
    .eq("user_id", userId)
    .order("read_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getAllReadingLogs(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<PhysicalReadingLog[]> {
  const { data, error } = await supabase
    .from("physical_reading_log")
    .select("*")
    .eq("user_id", userId)
    .order("read_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getMonthReadingLogs(
  supabase: TypedSupabaseClient,
  userId: string,
  year: number,
  month: number
): Promise<PhysicalReadingLog[]> {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const endMonth = month === 12 ? 1 : month + 1;
  const endYear = month === 12 ? year + 1 : year;
  const end = `${endYear}-${String(endMonth).padStart(2, "0")}-01`;

  const { data, error } = await supabase
    .from("physical_reading_log")
    .select("*")
    .eq("user_id", userId)
    .gte("read_date", start)
    .lt("read_date", end)
    .order("read_date", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getDailySurahTrackerForDate(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<DailySurahTracker[]> {
  const { data, error } = await supabase
    .from("daily_surah_tracker")
    .select("*")
    .eq("user_id", userId)
    .eq("track_date", date);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function getDailySurahTrackerRange(
  supabase: TypedSupabaseClient,
  userId: string,
  startDate: string,
  endDate: string
): Promise<DailySurahTracker[]> {
  const { data, error } = await supabase
    .from("daily_surah_tracker")
    .select("*")
    .eq("user_id", userId)
    .gte("track_date", startDate)
    .lte("track_date", endDate)
    .eq("is_completed", true);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export type DailyAyahSummary = { date: string; total: number };

export function summarizeLogsByDate(logs: PhysicalReadingLog[]): DailyAyahSummary[] {
  const map = new Map<string, number>();
  for (const log of logs) {
    map.set(log.read_date, (map.get(log.read_date) ?? 0) + log.total_ayahs_read);
  }
  return Array.from(map.entries())
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getWeekAyahTotal(logs: PhysicalReadingLog[], today = new Date()): number {
  const end = new Date(today);
  end.setHours(0, 0, 0, 0);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);
  const startKey = todayDateString(start);
  const endKey = todayDateString(end);

  return logs
    .filter((l) => l.read_date >= startKey && l.read_date <= endKey)
    .reduce((sum, l) => sum + l.total_ayahs_read, 0);
}

async function updateSurahStreakInternal(
  supabase: TypedSupabaseClient,
  userId: string,
  surahNum: number,
  surahName: string,
  completedDate = todayDateString()
): Promise<SurahStreak> {
  const { data: streak } = await supabase
    .from("surah_streaks")
    .select("*")
    .eq("user_id", userId)
    .eq("surah_num", surahNum)
    .maybeSingle();

  const yesterday = new Date(`${completedDate}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = todayDateString(yesterday);

  const isConsecutive = streak?.last_completed === yesterdayStr;
  const newStreak = isConsecutive ? (streak?.current_streak ?? 0) + 1 : 1;
  const newBest = Math.max(newStreak, streak?.best_streak ?? 0);

  const row = {
    user_id: userId,
    surah_num: surahNum,
    surah_name: surahName,
    current_streak: newStreak,
    best_streak: newBest,
    total_completions: (streak?.total_completions ?? 0) + 1,
    last_completed: completedDate,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("surah_streaks")
    .upsert(row, { onConflict: "user_id,surah_num" })
    .select("*")
    .single();

  return unwrap(data, error);
}

async function updateReadingProgressAfterLog(
  supabase: TypedSupabaseClient,
  userId: string,
  ayahsAdded: number,
  surahNum: number,
  toAyah: number,
  readDate = todayDateString()
): Promise<QuranReadingProgress> {
  const progress = await ensureReadingProgress(supabase, userId);

  const yesterday = new Date(`${readDate}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayStr = todayDateString(yesterday);

  let readingStreak = progress.reading_streak;
  if (progress.last_read_date === readDate) {
    readingStreak = progress.reading_streak;
  } else if (progress.last_read_date === yesterdayStr) {
    readingStreak = progress.reading_streak + 1;
  } else {
    readingStreak = 1;
  }

  const bestStreak = Math.max(readingStreak, progress.best_streak);

  const { data, error } = await supabase
    .from("quran_reading_progress")
    .update({
      total_ayahs_read: progress.total_ayahs_read + ayahsAdded,
      reading_streak: readingStreak,
      best_streak: bestStreak,
      last_read_date: readDate,
      last_surah: surahNum,
      last_ayah: toAyah,
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId)
    .select("*")
    .single();

  const updated = unwrap(data, error);

  const allLogs = await getAllReadingLogs(supabase, userId);
  const ayahLookup = Object.fromEntries(
    SURAH_AYAH_COUNTS.map((count, i) => [i + 1, count])
  );
  const completed = countFullyReadSurahsFromLogs(allLogs, ayahLookup);

  await supabase
    .from("quran_reading_progress")
    .update({ total_surahs_completed: completed })
    .eq("user_id", userId);

  return { ...updated, total_surahs_completed: completed };
}

export function countFullyReadSurahsFromLogs(
  logs: PhysicalReadingLog[],
  surahAyahCounts: Record<number, number> | Map<number, number>
): number {
  const lookup =
    surahAyahCounts instanceof Map
      ? surahAyahCounts
      : new Map(Object.entries(surahAyahCounts).map(([k, v]) => [Number(k), v]));

  const bySurah = new Map<number, { from: number; to: number }[]>();
  for (const log of logs) {
    const ranges = bySurah.get(log.surah_num) ?? [];
    ranges.push({ from: log.from_ayah, to: log.to_ayah });
    bySurah.set(log.surah_num, ranges);
  }

  let count = 0;
  Array.from(bySurah.keys()).forEach((surahNum) => {
    const ranges = bySurah.get(surahNum)!;
    const total = lookup.get(surahNum);
    if (!total) return;
    if (countUniqueAyahs(ranges) >= total) count++;
  });
  return count;
}

const MAX_PAST_DAYS = 7;

export async function logReading(
  supabase: TypedSupabaseClient,
  row: PhysicalReadingLogInsert
): Promise<PhysicalReadingLog> {
  const readDate = row.read_date ?? todayDateString();

  // Validate read_date: must not be in the future or more than 7 days ago
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const minDate = new Date(today);
  minDate.setDate(today.getDate() - MAX_PAST_DAYS);
  const logDate = new Date(readDate);
  if (logDate > today) {
    throw new SupabaseAppError("read_date cannot be in the future", "INVALID_DATE");
  }
  if (logDate < minDate) {
    throw new SupabaseAppError(
      `read_date cannot be more than ${MAX_PAST_DAYS} days in the past`,
      "INVALID_DATE"
    );
  }

  const totalAyahs = row.total_ayahs_read ?? ayahsInRange(row.from_ayah, row.to_ayah);

  const { data, error } = await supabase
    .from("physical_reading_log")
    .insert({ ...row, read_date: readDate, total_ayahs_read: totalAyahs })
    .select("*")
    .single();

  const log = unwrap(data, error);
  await updateReadingProgressAfterLog(
    supabase,
    row.user_id,
    totalAyahs,
    row.surah_num,
    row.to_ayah,
    readDate
  );
  return log;
}

export async function deleteReadingLog(
  supabase: TypedSupabaseClient,
  userId: string,
  logId: string
): Promise<void> {
  const { data: log, error: fetchError } = await supabase
    .from("physical_reading_log")
    .select("*")
    .eq("id", logId)
    .eq("user_id", userId)
    .single();

  if (fetchError) throw new SupabaseAppError(fetchError.message, fetchError.code);
  if (!log) return;

  const { error } = await supabase
    .from("physical_reading_log")
    .delete()
    .eq("id", logId)
    .eq("user_id", userId);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const progress = await ensureReadingProgress(supabase, userId);
  await supabase
    .from("quran_reading_progress")
    .update({
      total_ayahs_read: Math.max(0, progress.total_ayahs_read - log.total_ayahs_read),
      updated_at: new Date().toISOString(),
    })
    .eq("user_id", userId);
}

export async function markSurahAsRead(
  supabase: TypedSupabaseClient,
  userId: string,
  surah: Pick<Surah, "number" | "englishName" | "name" | "numberOfAyahs">,
  meta?: {
    surahArabic?: string;
    frequency?: SurahTrackFrequency;
    readingType?: ReadingType;
    alsoLogReading?: boolean;
  }
): Promise<{ tracker: DailySurahTracker; streak: SurahStreak }> {
  const today = todayDateString();
  const arabic = meta?.surahArabic ?? surah.name;
  const frequency = meta?.frequency ?? "daily";

  const { data: tracker, error: trackerError } = await supabase
    .from("daily_surah_tracker")
    .upsert(
      {
        user_id: userId,
        surah_num: surah.number,
        surah_name: surah.englishName,
        surah_arabic: arabic,
        track_date: today,
        is_completed: true,
        frequency,
        completed_at: new Date().toISOString(),
      },
      { onConflict: "user_id,surah_num,track_date" }
    )
    .select("*")
    .single();

  const trackerRow = unwrap(tracker, trackerError);
  const streak = await updateSurahStreakInternal(
    supabase,
    userId,
    surah.number,
    surah.englishName,
    today
  );

  if (meta?.alsoLogReading !== false) {
    await logReading(supabase, {
      user_id: userId,
      surah_num: surah.number,
      surah_name: surah.englishName,
      from_ayah: 1,
      to_ayah: surah.numberOfAyahs,
      total_ayahs_read: surah.numberOfAyahs,
      read_date: today,
      reading_type: meta?.readingType ?? "physical",
    });
  }

  return { tracker: trackerRow, streak };
}

export async function quickLogFullSurah(
  supabase: TypedSupabaseClient,
  userId: string,
  surah: Pick<Surah, "number" | "englishName" | "name" | "numberOfAyahs">,
  readingType: ReadingType = "physical"
): Promise<PhysicalReadingLog> {
  const tracked = TRACKED_SURAHS.find((s) => s.surahNum === surah.number);
  if (tracked) {
    await markSurahAsRead(supabase, userId, surah, {
      surahArabic: tracked.arabic,
      frequency: tracked.frequency,
      readingType,
      alsoLogReading: false,
    });
  }

  return logReading(supabase, {
    user_id: userId,
    surah_num: surah.number,
    surah_name: surah.englishName,
    from_ayah: 1,
    to_ayah: surah.numberOfAyahs,
    total_ayahs_read: surah.numberOfAyahs,
    reading_type: readingType,
  });
}

export async function addCustomTrackedSurah(
  supabase: TypedSupabaseClient,
  userId: string,
  surah: Pick<Surah, "number" | "englishName" | "name">,
  frequency: SurahTrackFrequency
): Promise<SurahStreak> {
  const { data, error } = await supabase
    .from("surah_streaks")
    .upsert(
      {
        user_id: userId,
        surah_num: surah.number,
        surah_name: surah.englishName,
        current_streak: 0,
        best_streak: 0,
        total_completions: 0,
      },
      { onConflict: "user_id,surah_num" }
    )
    .select("*")
    .single();

  const streak = unwrap(data, error);

  await supabase.from("daily_surah_tracker").upsert(
    {
      user_id: userId,
      surah_num: surah.number,
      surah_name: surah.englishName,
      surah_arabic: surah.name,
      track_date: todayDateString(),
      is_completed: false,
      frequency,
    },
    { onConflict: "user_id,surah_num,track_date" }
  );

  return streak;
}

export function buildReadingStats(logs: PhysicalReadingLog[], surahs: Surah[]) {
  return buildSurahReadingStats(logs, surahs);
}

export function countCompletedSurahs(logs: PhysicalReadingLog[], surahs: Surah[]): number {
  const stats = buildSurahReadingStats(logs, surahs);
  let count = 0;
  for (const surah of surahs) {
    const s = stats.get(surah.number);
    if (s && s.uniqueAyahsRead >= surah.numberOfAyahs) count++;
  }
  return count;
}

export function computeReadingStreakFromLogs(logs: PhysicalReadingLog[]): {
  current: number;
  best: number;
} {
  const dates = Array.from(new Set(logs.map((l) => l.read_date))).sort();
  if (dates.length === 0) return { current: 0, best: 0 };

  let best = 1;
  let run = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(`${dates[i - 1]}T12:00:00`);
    const curr = new Date(`${dates[i]}T12:00:00`);
    const diff = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diff === 1) {
      run++;
      best = Math.max(best, run);
    } else if (diff > 1) {
      run = 1;
    }
  }

  const today = todayDateString();
  const yesterday = todayDateString(new Date(Date.now() - 86400000));
  const dateSet = new Set(dates);
  let current = 0;
  if (dateSet.has(today) || dateSet.has(yesterday)) {
    let cursor = dateSet.has(today) ? today : yesterday;
    current = 1;
    while (true) {
      const d = new Date(`${cursor}T12:00:00`);
      d.setDate(d.getDate() - 1);
      const prev = todayDateString(d);
      if (!dateSet.has(prev)) break;
      current++;
      cursor = prev;
    }
  }

  return { current, best: Math.max(best, current) };
}
