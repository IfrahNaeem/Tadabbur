import type { PhysicalReadingLog, ReadingType, Surah, SurahTrackFrequency } from "@/types";
import { TOTAL_QURAN_VERSES } from "@/lib/dashboard";

export type TrackedSurahMeta = {
  surahNum: number;
  name: string;
  arabic: string;
  englishName: string;
  ayahCount: number;
  frequency: SurahTrackFrequency;
  hadith?: string;
  hadithSource?: string;
  icon: string;
};

export const TRACKED_SURAHS: TrackedSurahMeta[] = [
  {
    surahNum: 36,
    name: "Yaseen",
    arabic: "يس",
    englishName: "Yaseen",
    ayahCount: 83,
    frequency: "daily",
    hadith: "The heart of the Quran is Surah Yaseen",
    hadithSource: "Tirmidhi",
    icon: "يس",
  },
  {
    surahNum: 67,
    name: "Al-Mulk",
    arabic: "تَبَارَكَ",
    englishName: "Al-Mulk",
    ayahCount: 30,
    frequency: "daily",
    hadith: "It is the protector — it protects from the punishment of the grave",
    hadithSource: "Abu Dawud",
    icon: "🌙",
  },
  {
    surahNum: 56,
    name: "Al-Waqiah",
    arabic: "إِذَا وَقَعَتِ",
    englishName: "Al-Waqiah",
    ayahCount: 96,
    frequency: "daily",
    hadith: "Whoever reads it every night will never be afflicted by poverty",
    hadithSource: "Ibn Masud",
    icon: "⭐",
  },
  {
    surahNum: 18,
    name: "Al-Kahf",
    arabic: "الْكَهْف",
    englishName: "Al-Kahf",
    ayahCount: 110,
    frequency: "friday",
    hadith:
      "Whoever reads it on Friday, light will shine for him between the two Fridays",
    hadithSource: "Sahih Muslim",
    icon: "📖",
  },
];

/** Ayah count per surah (1–114). */
export const SURAH_AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98,
  135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11,
  18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17,
  19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6,
] as const;

/** Approximate ayah count per juz (1–30). */
export const JUZ_AYAH_COUNTS: readonly number[] = [
  148, 111, 125, 131, 124, 110, 149, 142, 159, 127, 151, 170, 154, 227, 185, 269, 190, 202,
  339, 171, 178, 169, 357, 175, 246, 195, 399, 137, 431, 564,
] as const;

export type ReadingSurahMapStatus = "none" | "partial" | "complete" | "multiple";

export type SurahReadingStats = {
  surahNum: number;
  uniqueAyahsRead: number;
  fullReadCount: number;
  status: ReadingSurahMapStatus;
  lastReadDate: string | null;
};

export const WEEKLY_GOAL_KEY = "reading-weekly-ayah-goal";

export function todayDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function isFriday(date = new Date()): boolean {
  return date.getDay() === 5;
}

export function daysUntilFriday(date = new Date()): number {
  const day = date.getDay();
  if (day === 5) return 0;
  return (5 - day + 7) % 7 || 7;
}

export function formatReadingDate(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00`);
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

export function ayahsInRange(from: number, to: number): number {
  return Math.max(0, to - from + 1);
}

export function globalAyahIndex(surahNum: number, ayahNum: number): number {
  let index = 0;
  for (let i = 0; i < surahNum - 1; i++) {
    index += SURAH_AYAH_COUNTS[i] ?? 0;
  }
  return index + ayahNum;
}

export function mergeAyahRanges(
  ranges: { from: number; to: number }[]
): { from: number; to: number }[] {
  if (ranges.length === 0) return [];
  const sorted = [...ranges].sort((a, b) => a.from - b.from);
  const merged: { from: number; to: number }[] = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const last = merged[merged.length - 1];
    const curr = sorted[i];
    if (curr.from <= last.to + 1) {
      last.to = Math.max(last.to, curr.to);
    } else {
      merged.push({ ...curr });
    }
  }
  return merged;
}

export function countUniqueAyahs(ranges: { from: number; to: number }[]): number {
  return mergeAyahRanges(ranges).reduce((sum, r) => sum + ayahsInRange(r.from, r.to), 0);
}

export function buildSurahReadingStats(
  logs: PhysicalReadingLog[],
  surahs: Surah[]
): Map<number, SurahReadingStats> {
  const bySurah = new Map<number, PhysicalReadingLog[]>();
  for (const log of logs) {
    const list = bySurah.get(log.surah_num) ?? [];
    list.push(log);
    bySurah.set(log.surah_num, list);
  }

  const result = new Map<number, SurahReadingStats>();

  for (const surah of surahs) {
    const surahLogs = bySurah.get(surah.number) ?? [];
    const ranges = surahLogs.map((l) => ({ from: l.from_ayah, to: l.to_ayah }));
    const uniqueAyahsRead = countUniqueAyahs(ranges);
    const fullReadCount = surahLogs.filter(
      (l) => l.from_ayah === 1 && l.to_ayah >= surah.numberOfAyahs
    ).length;

    let status: ReadingSurahMapStatus = "none";
    if (uniqueAyahsRead >= surah.numberOfAyahs) {
      status = fullReadCount > 1 ? "multiple" : "complete";
    } else if (uniqueAyahsRead > 0) {
      status = "partial";
    }

    const lastReadDate =
      surahLogs.length > 0
        ? surahLogs.reduce((latest, l) => (l.read_date > latest ? l.read_date : latest), surahLogs[0].read_date)
        : null;

    result.set(surah.number, {
      surahNum: surah.number,
      uniqueAyahsRead,
      fullReadCount,
      status,
      lastReadDate,
    });
  }

  return result;
}

export function computeJuzzProgress(logs: PhysicalReadingLog[]): { juz: number; pct: number }[] {
  const readIndices = new Set<number>();
  for (const log of logs) {
    for (let a = log.from_ayah; a <= log.to_ayah; a++) {
      readIndices.add(globalAyahIndex(log.surah_num, a));
    }
  }

  let offset = 0;
  return JUZ_AYAH_COUNTS.map((count, i) => {
    const start = offset + 1;
    const end = offset + count;
    let readInJuz = 0;
    for (let idx = start; idx <= end; idx++) {
      if (readIndices.has(idx)) readInJuz++;
    }
    offset += count;
    return {
      juz: i + 1,
      pct: count > 0 ? Math.round((readInJuz / count) * 100) : 0,
    };
  });
}

export function computeKhatmCount(totalAyahsRead: number): number {
  return Math.floor(totalAyahsRead / TOTAL_QURAN_VERSES);
}

export function estimateOneRukuAyahs(totalAyahs: number): number {
  return Math.max(1, Math.ceil(totalAyahs / 8));
}

export function readingTypeIcon(type: ReadingType): string {
  if (type === "digital") return "📱";
  if (type === "both") return "📖📱";
  return "📖";
}

export function getTrackedSurahMeta(surahNum: number): TrackedSurahMeta | undefined {
  return TRACKED_SURAHS.find((s) => s.surahNum === surahNum);
}

export function loadWeeklyGoal(): number {
  if (typeof window === "undefined") return 500;
  try {
    const raw = localStorage.getItem(WEEKLY_GOAL_KEY);
    if (raw) {
      const n = Number.parseInt(raw, 10);
      if (!Number.isNaN(n) && n > 0) return n;
    }
  } catch {
    /* ignore */
  }
  return 500;
}

export function saveWeeklyGoal(goal: number): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(WEEKLY_GOAL_KEY, String(goal));
}

export async function showReadingCelebration(): Promise<void> {
  if (typeof window === "undefined") return;
  const confetti = (await import("canvas-confetti")).default;
  confetti({
    particleCount: 100,
    spread: 70,
    colors: ["#C9A84C", "#1B2A4A", "#F5F0E8"],
    origin: { y: 0.6 },
  });
}

export const READING_MAP_COLORS: Record<ReadingSurahMapStatus, string> = {
  none: "#E8E4DC",
  partial: "#E8C547",
  complete: "#22C55E",
  multiple: "#3B82F6",
};
