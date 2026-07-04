import type { ReadingPlan, Surah } from "@/types";
import { getReadingPlanTarget, TOTAL_QURAN_VERSES } from "@/lib/dashboard";

export { TOTAL_QURAN_VERSES };

export type SurahMapStatus = "none" | "partial" | "complete" | "complete-tadabbur";

export type SurahMapCell = {
  surahNum: number;
  englishName: string;
  arabicName: string;
  totalAyahs: number;
  readCount: number;
  tadabburCount: number;
  status: SurahMapStatus;
  x: number;
  y: number;
  w: number;
  h: number;
};

export type ActivityLevel = 0 | 1 | 2;

export type CalendarDay = {
  date: string;
  level: ActivityLevel;
};

export type StreakStats = {
  current: number;
  longest: number;
};

export type PlanPace = "ahead" | "on-track" | "behind";

export type ReadingPlanStatus = {
  pace: PlanPace;
  planDays: number;
  daysElapsed: number;
  daysRemaining: number;
  planTarget: number;
  expectedVerses: number;
  progressPct: number;
};

export const SURAH_MAP_COLORS: Record<SurahMapStatus, string> = {
  none: "#2C2C2C",
  partial: "#4A6FA5",
  complete: "#1B2A4A",
  "complete-tadabbur": "#C9A84C",
};

export const READING_PLAN_LABELS: Record<ReadingPlan, string> = {
  "30": "Complete the Quran in 30 days",
  "60": "Complete the Quran in 60 days",
  "90": "Complete the Quran in 90 days",
  "365": "Complete the Quran in one year",
  custom: "Your custom reading plan",
};

export function getSurahMapStatus(
  readCount: number,
  totalAyahs: number,
  tadabburCount: number
): SurahMapStatus {
  if (readCount <= 0) return "none";
  if (readCount >= totalAyahs) {
    return tadabburCount > 0 ? "complete-tadabbur" : "complete";
  }
  return "partial";
}

type TreemapNode = { id: number; value: number };

function sliceAndDiceTreemap(
  nodes: TreemapNode[],
  x: number,
  y: number,
  w: number,
  h: number,
  depth: number
): Array<{ id: number; x: number; y: number; w: number; h: number }> {
  if (nodes.length === 0) return [];
  if (nodes.length === 1) {
    return [{ id: nodes[0].id, x, y, w, h }];
  }

  const total = nodes.reduce((sum, node) => sum + node.value, 0);
  const mid = Math.ceil(nodes.length / 2);
  const left = nodes.slice(0, mid);
  const right = nodes.slice(mid);
  const leftTotal = left.reduce((sum, node) => sum + node.value, 0);
  const ratio = leftTotal / total;

  if (depth % 2 === 0) {
    const leftWidth = w * ratio;
    return [
      ...sliceAndDiceTreemap(left, x, y, leftWidth, h, depth + 1),
      ...sliceAndDiceTreemap(right, x + leftWidth, y, w - leftWidth, h, depth + 1),
    ];
  }

  const leftHeight = h * ratio;
  return [
    ...sliceAndDiceTreemap(left, x, y, w, leftHeight, depth + 1),
    ...sliceAndDiceTreemap(right, x, y + leftHeight, w, h - leftHeight, depth + 1),
  ];
}

/** Proportional treemap layout for all 114 surahs (values = ayah counts). */
export function layoutSurahTreemap(surahs: Surah[]): Map<number, { x: number; y: number; w: number; h: number }> {
  const nodes = surahs
    .map((surah) => ({ id: surah.number, value: surah.numberOfAyahs }))
    .sort((a, b) => b.value - a.value);

  const rects = sliceAndDiceTreemap(nodes, 0, 0, 100, 100, 0);
  return new Map(rects.map((rect) => [rect.id, rect]));
}

export function buildSurahMapCells(
  surahs: Surah[],
  readProgress: Record<number, number>,
  tadabburProgress: Record<number, number>
): SurahMapCell[] {
  const layout = layoutSurahTreemap(surahs);

  return surahs.map((surah) => {
    const readCount = readProgress[surah.number] ?? 0;
    const tadabburCount = tadabburProgress[surah.number] ?? 0;
    const rect = layout.get(surah.number) ?? { x: 0, y: 0, w: 0, h: 0 };

    return {
      surahNum: surah.number,
      englishName: surah.englishName,
      arabicName: surah.name,
      totalAyahs: surah.numberOfAyahs,
      readCount,
      tadabburCount,
      status: getSurahMapStatus(readCount, surah.numberOfAyahs, tadabburCount),
      ...rect,
    };
  });
}

export function countFullyReadSurahs(
  surahs: Surah[],
  readProgress: Record<number, number>
): number {
  return surahs.filter((surah) => (readProgress[surah.number] ?? 0) >= surah.numberOfAyahs).length;
}

export function toDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeStreakStats(activeDateKeys: string[], today = new Date()): StreakStats {
  if (activeDateKeys.length === 0) {
    return { current: 0, longest: 0 };
  }

  const sorted = Array.from(new Set(activeDateKeys)).sort();
  let longest = 1;
  let run = 1;

  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T12:00:00`);
    const curr = new Date(`${sorted[i]}T12:00:00`);
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);

    if (diffDays === 1) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (diffDays > 1) {
      run = 1;
    }
  }

  const todayKey = toDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toDateKey(yesterday);

  const activeSet = new Set(sorted);
  let current = 0;

  if (activeSet.has(todayKey) || activeSet.has(yesterdayKey)) {
    let cursor = activeSet.has(todayKey) ? todayKey : yesterdayKey;
    current = 1;

    while (true) {
      const date = new Date(`${cursor}T12:00:00`);
      date.setDate(date.getDate() - 1);
      const prevKey = toDateKey(date);
      if (!activeSet.has(prevKey)) break;
      current += 1;
      cursor = prevKey;
    }
  }

  return { current, longest: Math.max(longest, current) };
}

export function buildActivityCalendar(
  readDates: string[],
  tadabburDates: string[],
  days = 90,
  today = new Date()
): CalendarDay[] {
  const readSet = new Set(readDates.map((d) => d.slice(0, 10)));
  const tadabburSet = new Set(tadabburDates.map((d) => d.slice(0, 10)));
  const calendar: CalendarDay[] = [];

  const start = new Date(today);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));

  for (let i = 0; i < days; i++) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const key = toDateKey(date);

    let level: ActivityLevel = 0;
    if (tadabburSet.has(key)) level = 2;
    else if (readSet.has(key)) level = 1;

    calendar.push({ date: key, level });
  }

  return calendar;
}

export function getReadingPlanStatus(
  versesRead: number,
  plan: ReadingPlan,
  dailyGoal: number,
  planStartDate: Date,
  today = new Date()
): ReadingPlanStatus {
  const planDays = plan === "custom" ? 90 : parseInt(plan, 10);
  const planTarget = getReadingPlanTarget(plan, dailyGoal);

  const start = new Date(planStartDate);
  start.setHours(0, 0, 0, 0);
  const now = new Date(today);
  now.setHours(0, 0, 0, 0);

  const daysElapsed = Math.max(
    1,
    Math.floor((now.getTime() - start.getTime()) / 86400000) + 1
  );
  const daysRemaining = Math.max(0, planDays - daysElapsed + 1);
  const expectedVerses = Math.min(planTarget, daysElapsed * dailyGoal);
  const progressPct =
    planTarget > 0 ? Math.min(100, Math.round((versesRead / planTarget) * 100)) : 0;

  const diff = versesRead - expectedVerses;
  const threshold = Math.max(1, Math.round(dailyGoal * 0.5));

  let pace: PlanPace = "on-track";
  if (diff > threshold) pace = "ahead";
  else if (diff < -threshold) pace = "behind";

  return {
    pace,
    planDays,
    daysElapsed,
    daysRemaining,
    planTarget,
    expectedVerses,
    progressPct,
  };
}

export function isReportFromThisWeek(createdAt: string, today = new Date()): boolean {
  const created = new Date(createdAt);
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - 6);
  weekStart.setHours(0, 0, 0, 0);
  return created >= weekStart;
}

export function formatSurahProgress(cell: SurahMapCell): string {
  const readPct = Math.round((cell.readCount / cell.totalAyahs) * 100);
  return `${cell.readCount}/${cell.totalAyahs} ayahs (${readPct}%)`;
}
