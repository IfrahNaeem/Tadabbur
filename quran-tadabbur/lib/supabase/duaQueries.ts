import type { TypedSupabaseClient } from "./browser";
import { SupabaseAppError } from "./queries";
import { todayDateString } from "@/lib/tasbeeh";
import { yesterdayDateString } from "@/lib/namaz";
import type {
  AdhkarCompletion,
  AdhkarStreaks,
  Dua,
  DuaCategory,
  DuaProgress,
  DuaWithProgress,
} from "@/types";

function unwrap<T>(data: T | null, error: { message: string; code?: string } | null): T {
  if (error) throw new SupabaseAppError(error.message, error.code);
  if (data === null) throw new SupabaseAppError("No data returned");
  return data;
}

export async function getDuasByCategory(
  supabase: TypedSupabaseClient,
  category: DuaCategory
): Promise<Dua[]> {
  const { data, error } = await supabase
    .from("duas")
    .select("*")
    .eq("category", category)
    .order("order_num", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export async function ensureAdhkarStreaks(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<AdhkarStreaks> {
  const { data: existing, error } = await supabase
    .from("adhkar_streaks")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  if (existing) return existing;

  const { data: inserted, error: insertError } = await supabase
    .from("adhkar_streaks")
    .insert({ user_id: userId })
    .select("*")
    .single();

  return unwrap(inserted, insertError);
}

async function ensureDuaProgressRows(
  supabase: TypedSupabaseClient,
  userId: string,
  category: DuaCategory,
  date: string
): Promise<void> {
  const duas = await getDuasByCategory(supabase, category);
  if (duas.length === 0) return;

  const duaIds = duas.map((d) => d.id);
  const { data: existing, error } = await supabase
    .from("dua_progress")
    .select("dua_id")
    .eq("user_id", userId)
    .eq("date", date)
    .in("dua_id", duaIds);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const existingIds = new Set((existing ?? []).map((row) => row.dua_id));
  const missing = duas.filter((d) => !existingIds.has(d.id));

  if (missing.length === 0) return;

  const rows = missing.map((dua) => ({
    user_id: userId,
    dua_id: dua.id,
    date,
    current_count: 0,
    completed: false,
  }));

  const { error: insertError } = await supabase.from("dua_progress").insert(rows);
  if (insertError) throw new SupabaseAppError(insertError.message, insertError.code);
}

export async function getTodaysDuasWithProgress(
  supabase: TypedSupabaseClient,
  userId: string,
  category: DuaCategory,
  date = todayDateString()
): Promise<DuaWithProgress[]> {
  await ensureDuaProgressRows(supabase, userId, category, date);

  const duas = await getDuasByCategory(supabase, category);
  const { data: progressRows, error } = await supabase
    .from("dua_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .in(
      "dua_id",
      duas.map((d) => d.id)
    );

  if (error) throw new SupabaseAppError(error.message, error.code);

  const progressByDua = new Map((progressRows ?? []).map((p) => [p.dua_id, p]));

  return duas.map((dua) => ({
    ...dua,
    progress: progressByDua.get(dua.id) ?? null,
  }));
}

export async function incrementDuaCount(
  supabase: TypedSupabaseClient,
  userId: string,
  duaId: string,
  repeatCount: number,
  date = todayDateString()
): Promise<DuaProgress> {
  const { data: existing, error } = await supabase
    .from("dua_progress")
    .select("*")
    .eq("user_id", userId)
    .eq("dua_id", duaId)
    .eq("date", date)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);

  const currentCount = (existing?.current_count ?? 0) + 1;
  const completed = currentCount >= repeatCount;
  const completedAt = completed ? new Date().toISOString() : null;

  if (existing) {
    const { data: updated, error: updateError } = await supabase
      .from("dua_progress")
      .update({
        current_count: currentCount,
        completed,
        completed_at: completed ? completedAt : existing.completed_at,
      })
      .eq("id", existing.id)
      .select("*")
      .single();

    return unwrap(updated, updateError);
  }

  const { data: inserted, error: insertError } = await supabase
    .from("dua_progress")
    .insert({
      user_id: userId,
      dua_id: duaId,
      date,
      current_count: currentCount,
      completed,
      completed_at: completedAt,
    })
    .select("*")
    .single();

  return unwrap(inserted, insertError);
}

export async function getAdhkarCompletion(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<AdhkarCompletion | null> {
  const { data, error } = await supabase
    .from("adhkar_completion")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data;
}

function isCategoryComplete(items: DuaWithProgress[]): boolean {
  return items.length > 0 && items.every((item) => item.progress?.completed === true);
}

async function updateStreakForCategory(
  supabase: TypedSupabaseClient,
  userId: string,
  category: "morning" | "evening",
  date: string
): Promise<AdhkarStreaks> {
  const streaks = await ensureAdhkarStreaks(supabase, userId);
  const yesterday = yesterdayDateString(date);

  const isMorning = category === "morning";
  const lastDate = isMorning ? streaks.last_morning_date : streaks.last_evening_date;
  const currentStreak = isMorning
    ? streaks.morning_current_streak
    : streaks.evening_current_streak;
  const bestStreak = isMorning ? streaks.morning_best_streak : streaks.evening_best_streak;
  const totalCompletions = isMorning
    ? streaks.total_morning_completions
    : streaks.total_evening_completions;

  let nextStreak = 1;
  if (lastDate === yesterday) {
    nextStreak = currentStreak + 1;
  } else if (lastDate === date) {
    nextStreak = currentStreak;
  }

  const patch = isMorning
    ? {
        morning_current_streak: nextStreak,
        morning_best_streak: Math.max(bestStreak, nextStreak),
        total_morning_completions: totalCompletions + (lastDate === date ? 0 : 1),
        last_morning_date: date,
      }
    : {
        evening_current_streak: nextStreak,
        evening_best_streak: Math.max(bestStreak, nextStreak),
        total_evening_completions: totalCompletions + (lastDate === date ? 0 : 1),
        last_evening_date: date,
      };

  const { data: updated, error } = await supabase
    .from("adhkar_streaks")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("user_id", userId)
    .select("*")
    .single();

  return unwrap(updated, error);
}

/** Recompute daily adhkar completion after a dua is marked complete. */
export async function refreshAdhkarCompletion(
  supabase: TypedSupabaseClient,
  userId: string,
  category: DuaCategory,
  date = todayDateString()
): Promise<AdhkarCompletion | null> {
  if (category !== "morning" && category !== "evening") return null;

  const items = await getTodaysDuasWithProgress(supabase, userId, category, date);
  if (!isCategoryComplete(items)) return getAdhkarCompletion(supabase, userId, date);

  const now = new Date().toISOString();
  const { data: existing } = await supabase
    .from("adhkar_completion")
    .select("*")
    .eq("user_id", userId)
    .eq("date", date)
    .maybeSingle();

  const morningPatch =
    category === "morning"
      ? { morning_completed: true, morning_completed_at: now }
      : {};
  const eveningPatch =
    category === "evening"
      ? { evening_completed: true, evening_completed_at: now }
      : {};

  let completion: AdhkarCompletion;

  if (existing) {
    const alreadyDone =
      category === "morning" ? existing.morning_completed : existing.evening_completed;

    if (!alreadyDone) {
      await updateStreakForCategory(supabase, userId, category, date);
    }

    const { data: updated, error } = await supabase
      .from("adhkar_completion")
      .update({ ...morningPatch, ...eveningPatch })
      .eq("id", existing.id)
      .select("*")
      .single();

    completion = unwrap(updated, error);
  } else {
    await updateStreakForCategory(supabase, userId, category, date);

    const { data: inserted, error } = await supabase
      .from("adhkar_completion")
      .insert({
        user_id: userId,
        date,
        morning_completed: category === "morning",
        evening_completed: category === "evening",
        morning_completed_at: category === "morning" ? now : null,
        evening_completed_at: category === "evening" ? now : null,
      })
      .select("*")
      .single();

    completion = unwrap(inserted, error);
  }

  return completion;
}

export async function getAdhkarSummary(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<{
  morning: { completed: number; total: number; done: boolean };
  evening: { completed: number; total: number; done: boolean };
  streaks: AdhkarStreaks;
}> {
  const [morningItems, eveningItems, completion, streaks] = await Promise.all([
    getTodaysDuasWithProgress(supabase, userId, "morning", date),
    getTodaysDuasWithProgress(supabase, userId, "evening", date),
    getAdhkarCompletion(supabase, userId, date),
    ensureAdhkarStreaks(supabase, userId),
  ]);

  const countCompleted = (items: DuaWithProgress[]) =>
    items.filter((item) => item.progress?.completed).length;

  return {
    morning: {
      completed: countCompleted(morningItems),
      total: morningItems.length,
      done: completion?.morning_completed ?? false,
    },
    evening: {
      completed: countCompleted(eveningItems),
      total: eveningItems.length,
      done: completion?.evening_completed ?? false,
    },
    streaks,
  };
}

export async function setDuaCount(
  supabase: TypedSupabaseClient,
  userId: string,
  duaId: string,
  count: number,
  repeatCount: number,
  date = todayDateString()
): Promise<DuaProgress> {
  const clamped = Math.min(Math.max(0, count), repeatCount);
  const completed = clamped >= repeatCount;
  const completedAt = completed ? new Date().toISOString() : null;

  const { data, error } = await supabase
    .from("dua_progress")
    .upsert(
      {
        user_id: userId,
        dua_id: duaId,
        date,
        current_count: clamped,
        completed,
        completed_at: completedAt,
      },
      { onConflict: "user_id,dua_id,date" }
    )
    .select("*")
    .single();

  return unwrap(data, error);
}

export async function markDuaComplete(
  supabase: TypedSupabaseClient,
  userId: string,
  duaId: string,
  repeatCount: number,
  date = todayDateString()
): Promise<DuaProgress> {
  return setDuaCount(supabase, userId, duaId, repeatCount, repeatCount, date);
}

export async function toggleDuaComplete(
  supabase: TypedSupabaseClient,
  userId: string,
  duaId: string,
  repeatCount: number,
  currentlyCompleted: boolean,
  date = todayDateString()
): Promise<DuaProgress> {
  if (currentlyCompleted) {
    return setDuaCount(supabase, userId, duaId, 0, repeatCount, date);
  }
  return markDuaComplete(supabase, userId, duaId, repeatCount, date);
}

export async function markAllCategoryComplete(
  supabase: TypedSupabaseClient,
  userId: string,
  category: "morning" | "evening",
  date = todayDateString()
): Promise<{
  items: DuaWithProgress[];
  completion: AdhkarCompletion | null;
  streaks: AdhkarStreaks;
}> {
  const items = await getTodaysDuasWithProgress(supabase, userId, category, date);
  const now = new Date().toISOString();

  await Promise.all(
    items.map((item) =>
      supabase.from("dua_progress").upsert(
        {
          user_id: userId,
          dua_id: item.id,
          date,
          current_count: item.repeat_count,
          completed: true,
          completed_at: now,
        },
        { onConflict: "user_id,dua_id,date" }
      )
    )
  );

  const completion = await refreshAdhkarCompletion(supabase, userId, category, date);
  const streaks = await ensureAdhkarStreaks(supabase, userId);
  const updatedItems = await getTodaysDuasWithProgress(supabase, userId, category, date);

  return { items: updatedItems, completion, streaks };
}

export type AdhkarDayHistory = {
  date: string;
  morning_completed: boolean;
  evening_completed: boolean;
};

export async function getAdhkarHistoryMonth(
  supabase: TypedSupabaseClient,
  userId: string,
  year: number,
  month: number
): Promise<AdhkarDayHistory[]> {
  const start = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const { data, error } = await supabase
    .from("adhkar_completion")
    .select("date, morning_completed, evening_completed")
    .eq("user_id", userId)
    .gte("date", start)
    .lte("date", end)
    .order("date", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data ?? [];
}

export function computeMonthlyConsistency(history: AdhkarDayHistory[], year: number, month: number): number {
  const today = new Date();
  const isCurrentMonth =
    today.getFullYear() === year && today.getMonth() + 1 === month;
  const daysInScope = isCurrentMonth ? today.getDate() : new Date(year, month, 0).getDate();

  if (daysInScope === 0) return 0;

  const historyByDate = new Map(history.map((row) => [row.date, row]));
  let activeDays = 0;

  for (let day = 1; day <= daysInScope; day++) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    const row = historyByDate.get(date);
    if (row?.morning_completed || row?.evening_completed) activeDays += 1;
  }

  return Math.round((activeDays / daysInScope) * 100);
}
