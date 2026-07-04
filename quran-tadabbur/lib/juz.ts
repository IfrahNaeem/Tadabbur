/** First surah number where each Juz (1–30) begins. */
export const JUZ_FIRST_SURAH: readonly number[] = [
  1, 2, 2, 2, 3, 4, 4, 5, 6, 7, 8, 9, 11, 12, 15, 17, 18, 21, 23, 25, 27, 29, 33, 36, 39, 41, 46, 51, 58, 67,
] as const;

export function getJuzFirstSurah(juz: number): number {
  if (juz < 1 || juz > 30) return 1;
  return JUZ_FIRST_SURAH[juz - 1];
}

/** First surah for each A–Z letter (English name), for quick jump. */
export function buildAlphabetIndex(
  surahs: { number: number; englishName: string }[]
): Record<string, number> {
  const sorted = [...surahs].sort((a, b) =>
    a.englishName.localeCompare(b.englishName)
  );
  const index: Record<string, number> = {};
  for (const surah of sorted) {
    const letter = surah.englishName.charAt(0).toUpperCase();
    if (!index[letter]) index[letter] = surah.number;
  }
  return index;
}

export const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
