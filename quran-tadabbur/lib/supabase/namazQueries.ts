import type { TypedSupabaseClient } from "./browser";
import { SupabaseAppError } from "./queries";
import {
  PRAYER_NAMES,
  todayDateString,
  yesterdayDateString,
  type PrayerName,
  type PrayerStatus,
} from "@/lib/namaz";
import type { NamazTracker, QazaDebt } from "@/types";

function unwrap<T>(data: T | null, error: { message: string; code?: string } | null): T {
  if (error) throw new SupabaseAppError(error.message, error.code);
  if (data === null) throw new SupabaseAppError("No data returned");
  return data;
}

export async function ensureQazaDebt(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<QazaDebt[]> {
  const { data: existing, error } = await supabase
    .from("qaza_debt")
    .select("*")
    .eq("user_id", userId)
    .order("prayer_name");

  if (error) throw new SupabaseAppError(error.message, error.code);
  if (existing && existing.length > 0) return existing;

  const rows = PRAYER_NAMES.map((prayer_name) => ({
    user_id: userId,
    prayer_name,
    total_missed: 0,
    total_made_up: 0,
    remaining: 0,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("qaza_debt")
    .insert(rows)
    .select("*");

  if (insertError) throw new SupabaseAppError(insertError.message, insertError.code);
  return inserted ?? [];
}

async function incrementQazaDebt(
  supabase: TypedSupabaseClient,
  userId: string,
  prayerName: PrayerName,
  amount = 1
): Promise<void> {
  await ensureQazaDebt(supabase, userId);

  const { data: row } = await supabase
    .from("qaza_debt")
    .select("*")
    .eq("user_id", userId)
    .eq("prayer_name", prayerName)
    .single();

  if (!row) return;

  await supabase
    .from("qaza_debt")
    .update({
      total_missed: row.total_missed + amount,
      remaining: row.remaining + amount,
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id);
}

async function decrementQazaDebt(
  supabase: TypedSupabaseClient,
  userId: string,
  prayerName: PrayerName,
  amount = 1
): Promise<QazaDebt> {
  await ensureQazaDebt(supabase, userId);

  const { data: row, error } = await supabase
    .from("qaza_debt")
    .select("*")
    .eq("user_id", userId)
    .eq("prayer_name", prayerName)
    .single();

  if (error || !row) throw new SupabaseAppError(error?.message ?? "Qaza row not found");

  const madeUp = Math.min(amount, row.remaining);
  const { data: updated, error: updateError } = await supabase
    .from("qaza_debt")
    .update({
      total_made_up: row.total_made_up + madeUp,
      remaining: Math.max(0, row.remaining - madeUp),
      updated_at: new Date().toISOString(),
    })
    .eq("id", row.id)
    .select("*")
    .single();

  return unwrap(updated, updateError);
}

export async function processDayRollover(
  supabase: TypedSupabaseClient,
  userId: string,
  today = todayDateString()
): Promise<void> {
  const yesterday = yesterdayDateString(today);

  const { data: pending, error } = await supabase
    .from("namaz_tracker")
    .select("*")
    .eq("user_id", userId)
    .eq("prayer_date", yesterday)
    .eq("status", "pending");

  if (error) throw new SupabaseAppError(error.message, error.code);

  for (const row of pending ?? []) {
    await supabase.from("namaz_tracker").update({ status: "missed" }).eq("id", row.id);
    await incrementQazaDebt(supabase, userId, row.prayer_name as PrayerName, 1);
  }
}

export async function ensureTodayPrayers(
  supabase: TypedSupabaseClient,
  userId: string,
  date = todayDateString()
): Promise<NamazTracker[]> {
  await processDayRollover(supabase, userId, date);

  const { data: existing, error } = await supabase
    .from("namaz_tracker")
    .select("*")
    .eq("user_id", userId)
    .eq("prayer_date", date)
    .in("prayer_name", [...PRAYER_NAMES])
    .order("created_at", { ascending: true });

  if (error) throw new SupabaseAppError(error.message, error.code);

  const found = new Set((existing ?? []).map((r) => r.prayer_name));
  const missing = PRAYER_NAMES.filter((p) => !found.has(p));

  if (missing.length === 0) {
    return sortPrayers(existing ?? []);
  }

  const rows = missing.map((prayer_name) => ({
    user_id: userId,
    prayer_name,
    prayer_date: date,
    status: "pending" as PrayerStatus,
    prayer_type: "fard" as const,
    is_qaza: false,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("namaz_tracker")
    .insert(rows)
    .select("*");

  if (insertError) throw new SupabaseAppError(insertError.message, insertError.code);

  return sortPrayers([...(existing ?? []), ...(inserted ?? [])]);
}

function sortPrayers(rows: NamazTracker[]): NamazTracker[] {
  return [...rows].sort(
    (a, b) =>
      PRAYER_NAMES.indexOf(a.prayer_name as PrayerName) -
      PRAYER_NAMES.indexOf(b.prayer_name as PrayerName)
  );
}

export async function updatePrayerStatus(
  supabase: TypedSupabaseClient,
  userId: string,
  prayerId: string,
  status: PrayerStatus,
  options?: { isQaza?: boolean; addToDebt?: boolean; removeFromDebt?: boolean }
): Promise<NamazTracker> {
  const { data: prev } = await supabase
    .from("namaz_tracker")
    .select("*")
    .eq("id", prayerId)
    .eq("user_id", userId)
    .single();

  const { data, error } = await supabase
    .from("namaz_tracker")
    .update({
      status,
      is_qaza: options?.isQaza ?? status === "qaza",
    })
    .eq("id", prayerId)
    .eq("user_id", userId)
    .select("*")
    .single();

  const updated = unwrap(data, error);

  if (prev && options?.addToDebt) {
    await incrementQazaDebt(supabase, userId, prev.prayer_name as PrayerName, 1);
  }

  if (options?.removeFromDebt && prev) {
    await decrementQazaDebt(supabase, userId, prev.prayer_name as PrayerName, 1);
  }

  return updated;
}

export async function getQazaDebt(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<QazaDebt[]> {
  return ensureQazaDebt(supabase, userId);
}

export async function addQazaDebtBulk(
  supabase: TypedSupabaseClient,
  userId: string,
  amounts: Partial<Record<PrayerName, number>>
): Promise<QazaDebt[]> {
  await ensureQazaDebt(supabase, userId);

  for (const name of PRAYER_NAMES) {
    const amount = amounts[name] ?? 0;
    if (amount <= 0) continue;

    const { data: row } = await supabase
      .from("qaza_debt")
      .select("*")
      .eq("user_id", userId)
      .eq("prayer_name", name)
      .single();

    if (!row) continue;

    await supabase
      .from("qaza_debt")
      .update({
        total_missed: row.total_missed + amount,
        remaining: row.remaining + amount,
        updated_at: new Date().toISOString(),
      })
      .eq("id", row.id);
  }

  return getQazaDebt(supabase, userId);
}

export async function makeUpQazaPrayer(
  supabase: TypedSupabaseClient,
  userId: string,
  prayerName: PrayerName
): Promise<QazaDebt> {
  return decrementQazaDebt(supabase, userId, prayerName, 1);
}

export type DayPrayerSummary = {
  date: string;
  prayers: { name: PrayerName; status: PrayerStatus }[];
  allOnTime: boolean;
  anyRecorded: boolean;
};

export async function getPrayerHistory30Days(
  supabase: TypedSupabaseClient,
  userId: string
): Promise<DayPrayerSummary[]> {
  const since = new Date();
  since.setDate(since.getDate() - 29);
  const sinceStr = since.toISOString().slice(0, 10);

  const { data, error } = await supabase
    .from("namaz_tracker")
    .select("prayer_date, prayer_name, status")
    .eq("user_id", userId)
    .gte("prayer_date", sinceStr)
    .in("prayer_name", [...PRAYER_NAMES]);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const byDate = new Map<string, Map<PrayerName, PrayerStatus>>();
  for (const row of data ?? []) {
    const date = row.prayer_date;
    const map = byDate.get(date) ?? new Map();
    map.set(row.prayer_name as PrayerName, row.status as PrayerStatus);
    byDate.set(date, map);
  }

  const summaries: DayPrayerSummary[] = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const date = d.toISOString().slice(0, 10);
    const map = byDate.get(date);
    const prayers = PRAYER_NAMES.map((name) => ({
      name,
      status: (map?.get(name) ?? "pending") as PrayerStatus,
    }));
    const recorded = prayers.filter((p) => p.status !== "pending");
    summaries.push({
      date,
      prayers,
      allOnTime:
        recorded.length === PRAYER_NAMES.length &&
        prayers.every((p) => p.status === "prayed"),
      anyRecorded: recorded.length > 0,
    });
  }

  return summaries;
}

export type NamazStats = {
  totalPrayed: number;
  onTimePercent: number;
  currentStreak: number;
  bestStreak: number;
  qazaMadeUp: number;
  qazaRemaining: number;
  weeklyByPrayer: Record<PrayerName, number>;
};

export async function getNamazStats(
  supabase: TypedSupabaseClient,
  userId: string,
  history: DayPrayerSummary[]
): Promise<NamazStats> {
  const { data: allRows, error } = await supabase
    .from("namaz_tracker")
    .select("status, prayer_name, prayer_date")
    .eq("user_id", userId)
    .in("prayer_name", [...PRAYER_NAMES]);

  if (error) throw new SupabaseAppError(error.message, error.code);

  const rows = allRows ?? [];
  const prayed = rows.filter((r) => r.status === "prayed").length;
  const recorded = rows.filter((r) => r.status !== "pending").length;
  const onTimePercent = recorded > 0 ? Math.round((prayed / recorded) * 100) : 0;

  const debt = await getQazaDebt(supabase, userId);
  const qazaMadeUp = debt.reduce((s, d) => s + d.total_made_up, 0);
  const qazaRemaining = debt.reduce((s, d) => s + d.remaining, 0);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  const weekStr = weekAgo.toISOString().slice(0, 10);

  const weeklyByPrayer = PRAYER_NAMES.reduce(
    (acc, name) => {
      const count = rows.filter(
        (r) => r.prayer_name === name && r.status === "prayed" && r.prayer_date >= weekStr
      ).length;
      acc[name] = Math.round((count / 7) * 100);
      return acc;
    },
    {} as Record<PrayerName, number>
  );

  let currentStreak = 0;
  let bestStreak = 0;
  let run = 0;

  for (const day of history) {
    if (day.allOnTime) {
      run += 1;
      bestStreak = Math.max(bestStreak, run);
    } else {
      run = 0;
    }
  }

  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].allOnTime) currentStreak += 1;
    else break;
  }

  return {
    totalPrayed: prayed,
    onTimePercent,
    currentStreak,
    bestStreak,
    qazaMadeUp,
    qazaRemaining,
    weeklyByPrayer,
  };
}

export async function getDayPrayers(
  supabase: TypedSupabaseClient,
  userId: string,
  date: string
): Promise<NamazTracker[]> {
  const { data, error } = await supabase
    .from("namaz_tracker")
    .select("*")
    .eq("user_id", userId)
    .eq("prayer_date", date)
    .in("prayer_name", [...PRAYER_NAMES]);

  if (error) throw new SupabaseAppError(error.message, error.code);
  return sortPrayers(data ?? []);
}

export async function updateUserLocation(
  supabase: TypedSupabaseClient,
  userId: string,
  city: string,
  country: string
): Promise<void> {
  const { error } = await supabase.from("users").update({ city, country }).eq("id", userId);

  if (error) throw new SupabaseAppError(error.message, error.code);
}
