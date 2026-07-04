import type { Surah } from "@/types";

export type VerseCoords = { surah: number; ayah: number };

export function getAdjacentVerses(
  surahNum: number,
  ayahNum: number,
  surah: Pick<Surah, "numberOfAyahs">,
  allSurahs?: Pick<Surah, "number" | "numberOfAyahs">[]
): { prev: VerseCoords | null; next: VerseCoords | null } {
  let prev: VerseCoords | null = null;
  let next: VerseCoords | null = null;

  if (ayahNum > 1) {
    prev = { surah: surahNum, ayah: ayahNum - 1 };
  } else if (surahNum > 1) {
    const prevAyahs =
      allSurahs?.find((s) => s.number === surahNum - 1)?.numberOfAyahs ?? 286;
    prev = { surah: surahNum - 1, ayah: prevAyahs };
  }

  if (ayahNum < surah.numberOfAyahs) {
    next = { surah: surahNum, ayah: ayahNum + 1 };
  } else if (surahNum < 114) {
    next = { surah: surahNum + 1, ayah: 1 };
  }

  return { prev, next };
}
