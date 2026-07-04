import type { TasbeehInsert } from "@/types";

export type TasbeehPreset = {
  name: string;
  arabic: string;
  transliteration: string;
  translation: string;
  target_count: number;
  category: string;
};

/** Classic post-Salah sequence (counter tab). */
export const SALAH_SEQUENCE: TasbeehPreset[] = [
  {
    name: "SubhanAllah",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    translation: "Glory be to Allah",
    target_count: 33,
    category: "salah",
  },
  {
    name: "Alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    translation: "All praise is for Allah",
    target_count: 33,
    category: "salah",
  },
  {
    name: "AllahuAkbar",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest",
    target_count: 33,
    category: "salah",
  },
  {
    name: "Tawheed",
    arabic: "لَا إِلَٰهَ إِلَّا اللَّهُ",
    transliteration: "La ilaha illallah",
    translation: "There is no god but Allah",
    target_count: 1,
    category: "salah",
  },
];

/** Daily tracker defaults (higher targets). */
export const DEFAULT_DAILY_TASBEEH: TasbeehPreset[] = [
  {
    name: "SubhanAllah",
    arabic: "سُبْحَانَ اللَّهِ",
    transliteration: "SubhanAllah",
    translation: "Glory be to Allah",
    target_count: 99,
    category: "daily",
  },
  {
    name: "Alhamdulillah",
    arabic: "الْحَمْدُ لِلَّهِ",
    transliteration: "Alhamdulillah",
    translation: "All praise is for Allah",
    target_count: 99,
    category: "daily",
  },
  {
    name: "AllahuAkbar",
    arabic: "اللَّهُ أَكْبَرُ",
    transliteration: "Allahu Akbar",
    translation: "Allah is the Greatest",
    target_count: 33,
    category: "daily",
  },
  {
    name: "Istighfar",
    arabic: "أَسْتَغْفِرُ اللَّهَ",
    transliteration: "Astaghfirullah",
    translation: "I seek forgiveness from Allah",
    target_count: 100,
    category: "daily",
  },
  {
    name: "Durood Ibrahim",
    arabic: "اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ",
    transliteration: "Allahumma salli ala Muhammad",
    translation: "O Allah, send blessings upon Muhammad",
    target_count: 10,
    category: "daily",
  },
];

export function todayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

export function presetToInsert(
  userId: string,
  preset: TasbeehPreset,
  date = todayDateString()
): TasbeehInsert {
  return {
    user_id: userId,
    name: preset.name,
    arabic: preset.arabic,
    transliteration: preset.transliteration,
    translation: preset.translation,
    target_count: preset.target_count,
    current_count: 0,
    total_lifetime: 0,
    category: preset.category,
    is_daily: true,
    date,
    completed: false,
  };
}

export const TARGET_OPTIONS = [11, 33, 99, 100] as const;
