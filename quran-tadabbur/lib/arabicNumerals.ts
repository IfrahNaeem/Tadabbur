const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";

/** Convert Western digits to Arabic-Indic numerals (e.g. 7 → ٧). */
export function toArabicNumeral(num: number): string {
  return String(num).replace(/[0-9]/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export const BISMILLAH_AR =
  "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
