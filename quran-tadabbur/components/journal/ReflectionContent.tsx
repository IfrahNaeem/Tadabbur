"use client";

import { useState } from "react";
import type { LanguageFilter, ReflectionLanguage } from "@/lib/reflectionLanguages";
import { cn } from "@/lib/utils";

type ReflectionContentProps = {
  language: ReflectionLanguage;
  english: string;
  urdu?: string | null;
  viewFilter?: LanguageFilter;
  expanded?: boolean;
  maxPreview?: number;
  onTranslate?: (text: string, from: "urdu" | "english", to: "urdu" | "english") => Promise<string>;
};

function truncate(text: string, max: number) {
  if (text.length <= max) return text;
  return `${text.slice(0, max).trim()}…`;
}

export default function ReflectionContent({
  language,
  english,
  urdu,
  viewFilter = "all",
  expanded = false,
  maxPreview = 200,
  onTranslate,
}: ReflectionContentProps) {
  const [translation, setTranslation] = useState<string | null>(null);
  const [translating, setTranslating] = useState(false);

  const englishText = english.trim();
  const urduText = (urdu ?? "").trim();

  const showBothLayout =
    viewFilter === "both" ||
    (viewFilter === "all" && language === "both" && englishText && urduText);

  const showEnglishPrimary =
    viewFilter === "english" || (viewFilter === "all" && language !== "urdu");

  const showUrduPrimary =
    viewFilter === "urdu" || (viewFilter === "all" && language === "urdu");

  const handleTranslate = async (
    text: string,
    from: "urdu" | "english",
    to: "urdu" | "english"
  ) => {
    if (!onTranslate) return;
    setTranslating(true);
    try {
      const result = await onTranslate(text, from, to);
      setTranslation(result);
    } finally {
      setTranslating(false);
    }
  };

  if (showBothLayout && englishText && urduText) {
    const en = expanded ? englishText : truncate(englishText, maxPreview);
    const ur = expanded ? urduText : truncate(urduText, maxPreview);
    return (
      <div className="space-y-3">
        <p className="text-navy leading-relaxed whitespace-pre-wrap font-sans">{en}</p>
        <div className="flex items-center gap-2 text-gold/60">
          <span className="flex-1 h-px bg-gold/30" />
          <span className="text-xs">✦</span>
          <span className="flex-1 h-px bg-gold/30" />
        </div>
        <p
          className="font-urdu text-[20px] leading-[2.5] text-navy whitespace-pre-wrap text-right"
          dir="rtl"
          lang="ur"
        >
          {ur}
        </p>
      </div>
    );
  }

  if (showUrduPrimary) {
    const text = urduText || englishText;
    if (!text) return null;

    if (language === "english" && !urduText && viewFilter === "urdu") {
      return (
        <MissingTranslationBlock
          message="یہ عکاسی انگریزی میں لکھی گئی تھی"
          buttonLabel="ترجمہ کریں"
          loading={translating}
          onTranslate={() => void handleTranslate(englishText, "english", "urdu")}
          translation={translation}
        />
      );
    }

    const display = expanded ? text : truncate(text, maxPreview);
    return (
      <div className="space-y-2">
        <p
          className="font-urdu text-[20px] leading-[2.5] text-navy whitespace-pre-wrap text-right"
          dir="rtl"
          lang="ur"
        >
          {display}
        </p>
        {translation && (
          <p className="text-sm text-navy-light italic border-t border-cream-dark pt-2">
            🤖 AI Translation: {translation}
          </p>
        )}
      </div>
    );
  }

  if (showEnglishPrimary) {
    if (language === "urdu" && !englishText && viewFilter === "english") {
      const urduOnly = urduText || englishText;
      return (
        <MissingTranslationBlock
          message="This reflection was written in Urdu"
          buttonLabel="Translate"
          loading={translating}
          onTranslate={() => void handleTranslate(urduOnly, "urdu", "english")}
          translation={translation}
        />
      );
    }

    const text = englishText || urduText;
    if (!text) return null;
    const display = expanded ? text : truncate(text, maxPreview);
    return (
      <div className="space-y-2">
        <p className="text-navy leading-relaxed whitespace-pre-wrap font-sans">{display}</p>
        {translation && (
          <p className="text-sm text-navy-light italic border-t border-cream-dark pt-2">
            🤖 AI Translation: {translation}
          </p>
        )}
      </div>
    );
  }

  return null;
}

function MissingTranslationBlock({
  message,
  buttonLabel,
  loading,
  onTranslate,
  translation,
}: {
  message: string;
  buttonLabel: string;
  loading: boolean;
  onTranslate: () => void;
  translation: string | null;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-navy-light italic">{message}</p>
      <button
        type="button"
        disabled={loading}
        onClick={onTranslate}
        className={cn(
          "text-sm font-medium text-gold-dark hover:text-gold transition-colors",
          loading && "opacity-50"
        )}
      >
        {loading ? "Translating…" : `[ ${buttonLabel} ]`}
      </button>
      {translation && (
        <p className="text-sm text-navy leading-relaxed whitespace-pre-wrap">{translation}</p>
      )}
    </div>
  );
}
