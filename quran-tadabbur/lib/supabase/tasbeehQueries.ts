import type { TypedSupabaseClient } from "./browser";
import { SupabaseAppError } from "./queries";
import {
  DEFAULT_DAILY_TASBEEH,
  presetToInsert,
  todayDateString,
} from "@/lib/tasbeeh";
import type { Tasbeeh, TasbeehInsert, VerseTasbeeh } from "@/types";

function unwrap<T>(data: T | null, error: { message: string; code?: string } | null): T {
  if (error) throw new SupabaseAppError(error.message, error.code);
  if (data === null) throw new SupabaseAppError("No data returned");
  return data;
}

/** Ensure today's daily tasbeeh rows exist for the user. */
export async function ensureDailyTasbeeh(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<Tasbeeh[]> {
  const { data: existing, error } = await supabase
    .from("tasbeeh")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .eq("is_daily", true)
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  if (existing && existing.length > 0) return existing;

  const rows = DEFAULT_DAILY_TASBEEH.map((preset) => presetToInsert(userId, preset, date));
  const { data: inserted, error: insertError } = await supabase
    .from("tasbeeh")
    .insert(rows)
    .select("*");

  if (insertError) throw new SupabaseAppError(insertError.message, insertError.code);
  return inserted ?? [];
}

export async function getTodaysTasbeeh(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<Tasbeeh[]> {
  await ensureDailyTasbeeh(supabase, userId, date);

  const { data, error } = await supabase
    .from("tasbeeh")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function createTasbeeh(
  supabase: TypedSupabaseClient,
  row: TasbeehInsert
): Promise<Tasbeeh> {
  const { data, error } = await supabase.from("tasbeeh").insert(row).select("*").single();
  return unwrap(data, error);
}

const MAX_TASBEEH_COUNT = 100_000;

export async function updateTasbeehProgress(
  supabase: TypedSupabaseClient,
  tasbeehId: string,
  userId: string,
  currentCount: number,
  completed: boolean
): Promise<Tasbeeh> {
  const date = todayDateString();

  // Clamp to safe range — prevents inflated stats via API manipulation
  const safeCount = Math.min(Math.max(0, Math.floor(currentCount)), MAX_TASBEEH_COUNT);

  const { data: existing } = await supabase
    .from("tasbeeh")
    .select("total_lifetime, current_count")
    .eq("id", tasbeehId)
    .eq("user_id", userId)
    .single();

  const prev = existing?.current_count ?? 0;
  const delta = Math.max(0, safeCount - prev);

  const { data, error } = await supabase
    .from("tasbeeh")
    .update({
      current_count: safeCount,
      completed,
      total_lifetime: (existing?.total_lifetime ?? 0) + delta,
    })
    .eq("id", tasbeehId)
    .eq("user_id", userId)
    .select("*")
    .single();

  const updated = unwrap(data, error);

  await supabase.from("tasbeeh_log").upsert(
    {
      user_id: userId,
      tasbeeh_id: tasbeehId,
      count: safeCount,
      date,
    },
    { onConflict: "user_id,tasbeeh_id,date" }
  );

  return updated;
}

export async function syncDailyTasbeehByName(
  supabase: TypedSupabaseClient,
  userId: string,
  name: string,
  delta: number,
  date = todayDateString()
): Promise<void> {
  if (delta <= 0) return;

  const { data: daily } = await supabase
    .from("tasbeeh")
    .select("id, current_count, target_count, total_lifetime")
    .eq("user_id", userId)
    .eq("date", date)
    .eq("is_daily", true)
    .eq("name", name)
    .maybeSingle();

  if (!daily) return;

  const newCount = daily.current_count + delta;
  const completed = newCount >= daily.target_count;

  await supabase
    .from("tasbeeh")
    .update({
      current_count: newCount,
      completed,
      total_lifetime: daily.total_lifetime + delta,
    })
    .eq("id", daily.id);

  await supabase.from("tasbeeh_log").upsert(
    {
      user_id: userId,
      tasbeeh_id: daily.id,
      count: newCount,
      date,
    },
    { onConflict: "user_id,tasbeeh_id,date" }
  );
}

export async function resetTasbeehCount(
  supabase: TypedSupabaseClient,
  tasbeehId: string,
  userId: string
): Promise<Tasbeeh> {
  const { data, error } = await supabase
    .from("tasbeeh")
    .update({ current_count: 0, completed: false })
    .eq("id", tasbeehId)
    .eq("user_id", userId)
    .select("*")
    .single();

  return unwrap(data, error);
}

export type DailyLogSummary = {
  date: string;
  total: number;
  completedAll: boolean;
  partial: boolean;
};

export async function getTasbeehLogsLast7Days(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<{ date: string; total: number }[]> {
  const since = new Date();
  since.setDate(since.getDate() - 6);
  const sinceStr = since.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("tasbeeh_log")
    .select("date, count")
    .eq("user_id", userId)
    .gte("date", sinceStr);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const byDate = new Map<string, number>();
  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    byDate.set(d.toISOString().slice(0, 10), 0);
  }

  for (const row of data ?? []) {
    byDate.set(row.date, (byDate.get(row.date) ?? 0) + row.count);
  }

  return Array.from(byDate.entries()).map(([date, total]) => ({ date, total }));
}

export async function getTasbeehHistoryMonth(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<DailyLogSummary[]> {
  const since = new Date();
  since.setDate(since.getDate() - 29);
  const sinceStr = since.toISOString().slice(0, 10);

  const [logsRes, tasbeehRes] = await Promise.all([
    supabase
      .from("tasbeeh_log")
      .select("date, count")
      .eq("user_id", userId)
      .gte("date", sinceStr),
    supabase
      .from("tasbeeh")
      .select("date, completed, is_daily")
      .eq("user_id", userId)
      .eq("is_daily", true)
      .gte("date", sinceStr),
  ]);

  if (logsRes.error) throw new SupabaseAppError(logsRes.error.message, logsRes.error.code);
  if (tasbeehRes.error) throw new SupabaseAppError(tasbeehRes.error.message, tasbeehRes.error.code);

  const totals = new Map<string, number>();
  for (const row of logsRes.data ?? []) {
    totals.set(row.date, (totals.get(row.date) ?? 0) + row.count);
  }

  const dailyByDate = new Map<string, { total: number; completed: number }>();
  for (const row of tasbeehRes.data ?? []) {
    const entry = dailyByDate.get(row.date) ?? { total: 0, completed: 0 };
    entry.total += 1;
    if (row.completed) entry.completed += 1;
    dailyByDate.set(row.date, entry);
  }

  const summaries: DailyLogSummary[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const date = d.toISOString().slice(0, 10);
    const total = totals.get(date) ?? 0;
    const daily = dailyByDate.get(date);
    const completedAll = daily ? daily.completed === daily.total && daily.total > 0 : false;
    summaries.push({
      date,
      total,
      completedAll,
      partial: total > 0 && !completedAll,
    });
  }

  return summaries;
}

export function computeTasbeehStreak(summaries: DailyLogSummary[]): {
  current: number;
  best: number;
} {
  let current = 0;
  let best = 0;
  let run = 0;

  const sorted = [...summaries].sort((a, b) => a.date.localeCompare(b.date));

  for (const day of sorted) {
    if (day.completedAll || day.total > 0) {
      run += 1;
      best = Math.max(best, run);
    } else {
      run = 0;
    }
  }

  for (let i = sorted.length - 1; i >= 0; i--) {
    const day = sorted[i];
    if (day.completedAll || day.total > 0) current += 1;
    else break;
  }

  return { current, best };
}

export async function getVerseTasbeehList(
  supabase: TypedSupabaseClient
): Promise<VerseTasbeeh[]> {
  const { data, error } = await supabase
    .from("verse_tasbeeh")
    .select("*")
    .order("surah_num", { ascending: true })
    .order("ayah_num", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

/** Counter-session rows (post-Salah sequence targets). Separate from daily tracker rows. */
export async function ensureCounterTasbeeh(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<Tasbeeh[]> {
  const { SALAH_SEQUENCE } = await import("@/lib/tasbeeh");

  const { data: existing, error } = await supabase
    .from("tasbeeh")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .eq("category", "counter")
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  if (existing && existing.length > 0) return existing;

  const rows = SALAH_SEQUENCE.map((preset) => ({
    ...presetToInsert(userId, preset, date),
    is_daily: false,
    category: "counter",
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("tasbeeh")
    .insert(rows)
    .select("*");

  if (insertError) throw new SupabaseAppError(insertError.message, insertError.code);
  return inserted ?? [];
}

export async function getCustomTasbeeh(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<Tasbeeh[]> {
  const { data, error } = await supabase
    .from("tasbeeh")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .eq("category", "custom")
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}
