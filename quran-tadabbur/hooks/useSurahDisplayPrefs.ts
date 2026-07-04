"use client";

import { useCallback, useEffect, useState } from "react";

export type SurahFontSize = "small" | "medium" | "large";

export type SurahDisplayPrefs = {
  showArabic: boolean;
  showEnglish: boolean;
  showUrdu: boolean;
  fontSize: SurahFontSize;
};

const STORAGE_KEY = "tadabbur:surah-display-prefs";

const DEFAULT_PREFS: SurahDisplayPrefs = {
  showArabic: true,
  showEnglish: true,
  showUrdu: false,
  fontSize: "medium",
};

function parseStoredPrefs(raw: string | null): SurahDisplayPrefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const parsed = JSON.parse(raw) as Partial<SurahDisplayPrefs>;
    return {
      showArabic: parsed.showArabic ?? DEFAULT_PREFS.showArabic,
      showEnglish: parsed.showEnglish ?? DEFAULT_PREFS.showEnglish,
      showUrdu: parsed.showUrdu ?? DEFAULT_PREFS.showUrdu,
      fontSize: parsed.fontSize ?? DEFAULT_PREFS.fontSize,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function useSurahDisplayPrefs() {
  const [prefs, setPrefs] = useState<SurahDisplayPrefs>(DEFAULT_PREFS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setPrefs(parseStoredPrefs(localStorage.getItem(STORAGE_KEY)));
    setReady(true);
  }, []);

  const updatePrefs = useCallback((patch: Partial<SurahDisplayPrefs>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  return { prefs, updatePrefs, ready };
}

export const ARABIC_FONT_SIZES: Record<
  SurahFontSize,
  { fontSize: string; lineHeight: string; wordSpacing: string }
> = {
  small: { fontSize: "22px", lineHeight: "2.6", wordSpacing: "6px" },
  medium: { fontSize: "26px", lineHeight: "2.8", wordSpacing: "8px" },
  large: { fontSize: "32px", lineHeight: "3.0", wordSpacing: "10px" },
};
