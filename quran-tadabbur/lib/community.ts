import type { TadabburTag } from "@/types";

export const COMMUNITY_TAG_FILTERS: { id: "all" | TadabburTag; label: string }[] = [
  { id: "all", label: "All" },
  { id: "lesson", label: "Lesson" },
  { id: "question", label: "Question" },
  { id: "action", label: "Action" },
  { id: "gratitude", label: "Gratitude" },
  { id: "dua", label: "Dua" },
];

export const TAG_LABELS: Record<TadabburTag, string> = {
  lesson: "Lesson",
  question: "Question",
  action: "Action",
  gratitude: "Gratitude",
  dua: "Dua",
};

export const TAG_BADGE_CLASS: Record<TadabburTag, string> = {
  lesson: "bg-navy/10 text-navy",
  question: "bg-gold/20 text-gold-dark",
  action: "bg-emerald-100 text-emerald-800",
  gratitude: "bg-violet-100 text-violet-800",
  dua: "bg-sky-100 text-sky-800",
};

export const REFLECTION_PREVIEW_MAX = 200;

export function formatVerseReference(
  surahName: string,
  surahNum: number,
  ayahNum: number
): string {
  return `${surahName} ${surahNum}:${ayahNum}`;
}

/** First 2–3 Arabic words from an ayah for a subtle verse snippet. */
export function extractArabicSnippet(arabicText: string, maxWords = 3): string {
  const words = arabicText.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "";
  const count = Math.min(maxWords, Math.max(2, words.length));
  return words.slice(0, count).join(" ");
}

export function truncateReflection(text: string, max = REFLECTION_PREVIEW_MAX): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max).trim()}…`;
}

export function isCommunityTag(tag: string | null): tag is TadabburTag {
  return tag === "lesson" || tag === "question" || tag === "action" || tag === "gratitude" || tag === "dua";
}
