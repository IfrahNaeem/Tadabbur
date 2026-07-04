import type { CommunityFeedPost, TadabburNote } from "@/types";

export type ReflectionLanguage = "english" | "urdu" | "both";
export type LanguageFilter = "all" | ReflectionLanguage;

export const LANGUAGE_FILTER_OPTIONS: { id: LanguageFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "english", label: "English" },
  { id: "urdu", label: "اردو" },
  { id: "both", label: "Both" },
];

export const WRITING_LANGUAGE_OPTIONS: { id: ReflectionLanguage; label: string }[] = [
  { id: "english", label: "English" },
  { id: "urdu", label: "اردو" },
  { id: "both", label: "Both" },
];

export function noteLanguage(note: Pick<TadabburNote, "language">): ReflectionLanguage {
  const lang = note.language;
  if (lang === "urdu" || lang === "both") return lang;
  return "english";
}

export function postLanguage(post: Pick<CommunityFeedPost, "language">): ReflectionLanguage {
  const lang = post.language;
  if (lang === "urdu" || lang === "both") return lang;
  return "english";
}

export function languageBadge(lang: ReflectionLanguage): { emoji: string; label: string } {
  switch (lang) {
    case "urdu":
      return { emoji: "🇵🇰", label: "اردو" };
    case "both":
      return { emoji: "🌍", label: "Both" };
    default:
      return { emoji: "🇺🇸", label: "English" };
  }
}

export function matchesLanguageFilter(
  lang: ReflectionLanguage,
  filter: LanguageFilter
): boolean {
  if (filter === "all") return true;
  if (filter === "english") return lang === "english" || lang === "both";
  if (filter === "urdu") return lang === "urdu" || lang === "both";
  return lang === "both";
}

export const WRITING_LANGUAGE_STORAGE_KEY = "writing_language";
export const URDU_HINT_DISMISSED_KEY = "urdu_keyboard_hint_dismissed";
