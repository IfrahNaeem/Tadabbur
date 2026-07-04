export function cn(...classes: (string | undefined | false)[]) {
  return classes.filter(Boolean).join(" ");
}

export function formatVerseRef(surah: number, ayah: number): string {
  return `${surah}:${ayah}`;
}

export function parseVerseRef(ref: string): { surah: number; ayah: number } | null {
  const match = ref.match(/^(\d+):(\d+)$/);
  if (!match) return null;
  return { surah: parseInt(match[1], 10), ayah: parseInt(match[2], 10) };
}

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

/** Format a number using Eastern Arabic numerals (e.g. 114 → ١١٤). */
export function toArabicNumeral(n: number): string {
  return String(n)
    .split("")
    .map((d) => ARABIC_DIGITS[parseInt(d, 10)] ?? d)
    .join("");
}
