export const PRAYER_NAMES = ["Fajr", "Zuhr", "Asr", "Maghrib", "Isha"] as const;
export type PrayerName = (typeof PRAYER_NAMES)[number];

export type PrayerStatus = "prayed" | "qaza" | "missed" | "pending";

export type RakaatLine = {
  label: string;
  optional?: boolean;
};

export type PrayerMeta = {
  name: PrayerName;
  arabic: string;
  emoji: string;
  summary: string;
  rakaat: RakaatLine[];
  totalRakaat: number;
};

export const PRAYER_META: Record<PrayerName, PrayerMeta> = {
  Fajr: {
    name: "Fajr",
    arabic: "فجر",
    emoji: "🌅",
    summary: "2 Sunnah + 2 Fard",
    rakaat: [
      { label: "2 Sunnah Muakkadah (before Fard)" },
      { label: "2 Fard" },
    ],
    totalRakaat: 4,
  },
  Zuhr: {
    name: "Zuhr",
    arabic: "ظهر",
    emoji: "🌞",
    summary: "4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl",
    rakaat: [
      { label: "4 Sunnah Muakkadah (before)" },
      { label: "4 Fard" },
      { label: "2 Sunnah Muakkadah (after)" },
      { label: "2 Nafl (optional)", optional: true },
    ],
    totalRakaat: 12,
  },
  Asr: {
    name: "Asr",
    arabic: "عصر",
    emoji: "🌆",
    summary: "4 Sunnah + 4 Fard",
    rakaat: [
      { label: "4 Sunnah Ghair Muakkadah (optional)", optional: true },
      { label: "4 Fard" },
    ],
    totalRakaat: 8,
  },
  Maghrib: {
    name: "Maghrib",
    arabic: "مغرب",
    emoji: "🌇",
    summary: "3 Fard + 2 Sunnah + 2 Nafl",
    rakaat: [
      { label: "3 Fard" },
      { label: "2 Sunnah Muakkadah (after)" },
      { label: "2 Nafl (optional)", optional: true },
    ],
    totalRakaat: 7,
  },
  Isha: {
    name: "Isha",
    arabic: "عشاء",
    emoji: "🌙",
    summary: "4 Sunnah + 4 Fard + 2 Sunnah + 2 Nafl + 3 Witr",
    rakaat: [
      { label: "4 Sunnah Ghair Muakkadah (optional)", optional: true },
      { label: "4 Fard" },
      { label: "2 Sunnah Muakkadah (after)" },
      { label: "2 Nafl (optional)", optional: true },
      { label: "3 Witr (Wajib)" },
    ],
    totalRakaat: 17,
  },
};

export const JUMMAH_RAKAAT: RakaatLine[] = [
  { label: "4 Sunnah (before)" },
  { label: "2 Fard (Jummah prayer)" },
  { label: "4 Sunnah (after)" },
  { label: "2 Sunnah (after)" },
  { label: "2 Nafl (after)", optional: true },
];

export const SALAH_HADITHS = [
  {
    text: "The first matter that the slave will be brought to account for on the Day of Judgment is the prayer.",
    source: "Sunan Abu Dawud",
  },
  {
    text: "The covenant between us and them is prayer; whoever abandons it has disbelieved.",
    source: "Sunan al-Tirmidhi",
  },
  {
    text: "Prayer is the pillar of religion. Whoever establishes it has established religion.",
    source: "Bayhaqi",
  },
  {
    text: "The coolness of my eyes is in prayer.",
    source: "Nasai",
  },
] as const;

export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function yesterdayDateString(from = todayDateString()): string {
  const d = new Date(`${from}T12:00:00`);
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

export function isFriday(date = new Date()): boolean {
  return date.getDay() === 5;
}

export function isRamadanMonth(hijriMonth: number): boolean {
  return hijriMonth === 9;
}

export function dailyHadith(date = todayDateString()) {
  const day = parseInt(date.slice(8, 10), 10) || 1;
  return SALAH_HADITHS[day % SALAH_HADITHS.length];
}

export function statusColor(status: PrayerStatus): string {
  switch (status) {
    case "prayed":
      return "border-emerald-400 bg-emerald-50";
    case "qaza":
      return "border-amber-400 bg-amber-50";
    case "missed":
      return "border-red-400 bg-red-50";
    default:
      return "border-cream-dark bg-white";
  }
}

export function statusDotColor(status: PrayerStatus): string {
  switch (status) {
    case "prayed":
      return "bg-emerald-500";
    case "qaza":
      return "bg-amber-400";
    case "missed":
      return "bg-red-500";
    default:
      return "bg-gray-300";
  }
}

export function daysToClearDebt(totalRemaining: number, dailyTarget: number): number | null {
  if (totalRemaining <= 0) return 0;
  if (dailyTarget <= 0) return null;
  return Math.ceil(totalRemaining / dailyTarget);
}
