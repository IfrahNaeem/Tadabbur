"use client";

import { useCallback, useEffect, useState } from "react";
import type { PreferredLanguage } from "@/types";
import {
  createBrowserSupabaseClient,
  getCurrentUser,
  getUserProfile,
  updateUserProfile,
} from "@/lib/supabase";

const STORAGE_KEY = "tadabbur:preferred-language";

function isPreferredLanguage(value: string): value is PreferredLanguage {
  return value === "english" || value === "urdu" || value === "both";
}

export function usePreferredLanguage(initial?: PreferredLanguage) {
  const [language, setLanguage] = useState<PreferredLanguage>(initial ?? "english");
  const [ready, setReady] = useState(!!initial);

  useEffect(() => {
    if (initial) {
      setLanguage(initial);
      setReady(true);
      return;
    }

    let cancelled = false;

    async function load() {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored && isPreferredLanguage(stored)) {
          if (!cancelled) setLanguage(stored);
        }

        const user = await getCurrentUser();
        if (!user) return;

        const supabase = createBrowserSupabaseClient();
        const profile = await getUserProfile(user.id, supabase);
        if (
          profile.preferred_language &&
          isPreferredLanguage(profile.preferred_language) &&
          !cancelled
        ) {
          setLanguage(profile.preferred_language);
          localStorage.setItem(STORAGE_KEY, profile.preferred_language);
        }
      } catch {
        // keep default / localStorage value
      } finally {
        if (!cancelled) setReady(true);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [initial]);

  const setPreferredLanguage = useCallback(async (next: PreferredLanguage) => {
    setLanguage(next);
    localStorage.setItem(STORAGE_KEY, next);

    try {
      const user = await getCurrentUser();
      if (!user) return;
      const supabase = createBrowserSupabaseClient();
      await updateUserProfile(user.id, { preferred_language: next }, supabase);
    } catch {
      // preference still saved locally
    }
  }, []);

  return { language, setPreferredLanguage, ready };
}
