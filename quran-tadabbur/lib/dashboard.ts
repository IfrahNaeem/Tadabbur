import type { ReadingPlan } from "@/types";

export const TOTAL_QURAN_VERSES = 6236;
export const LAST_READ_KEY = "tadabbur:last-read";

/** Ayah count per surah (1–114) — used to pick valid verse-of-day references. */
const SURAH_AYAH_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98,
  135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11,
  18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17,
  19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
] as const;

/** Same daily verse for all users — derived from calendar date. */
export function getVerseOfDay(date = new Date()): { surah: number; ayah: number } {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
  let remaining = dayOfYear % TOTAL_QURAN_VERSES;

  for (let i = 0; i < SURAH_AYAH_COUNTS.length; i++) {
    const count = SURAH_AYAH_COUNTS[i];
    if (remaining < count) {
      return { surah: i + 1, ayah: remaining + 1 };
    }
    remaining -= count;
  }

  return { surah: 114, ayah: 6 };
}

/** Bismillah — shown in surah header (not Surah 9). */
export const BISMILLAH =
  "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ";

export function getTimeGreeting(name: string, date = new Date()): string {
  const hour = date.getHours();
  const firstName = name.trim().split(/\s+/)[0] || "friend";

  if (hour < 12) return `Good morning, ${firstName}`;
  if (hour < 17) return `Good afternoon, ${firstName}`;
  if (hour < 21) return `Good evening, ${firstName}`;
  return `Good night, ${firstName}`;
}

export function formatEnglishDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

export function formatHijriDate(date = new Date()): string {
  return new Intl.DateTimeFormat("en-u-ca-islamic", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function getReadingPlanTarget(plan: ReadingPlan, dailyGoal: number): number {
  if (plan === "custom") return dailyGoal * 90;
  return parseInt(plan, 10) * dailyGoal;
}

export type SurahCompletionLevel = "none" | "read" | "tadabbur";

export function buildSurahCompletionMap(
  readSurahs: number[],
  tadabburSurahs: number[]
): SurahCompletionLevel[] {
  const readSet = new Set(readSurahs);
  const tadabburSet = new Set(tadabburSurahs);

  return Array.from({ length: 114 }, (_, i) => {
    const surah = i + 1;
    if (tadabburSet.has(surah)) return "tadabbur";
    if (readSet.has(surah)) return "read";
    return "none";
  });
}
