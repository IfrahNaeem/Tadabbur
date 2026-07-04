"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { useTasbeehFabOptional } from "@/components/tasbeeh/TasbeehFabProvider";
import { createBrowserSupabaseClient, createTasbeeh, getCurrentUser } from "@/lib/supabase";
import { todayDateString } from "@/lib/tasbeeh";
import type { VerseTasbeeh } from "@/types";

type VerseTasbeehSuggestion = {
  tasbeeh_arabic: string;
  tasbeeh_name: string;
  transliteration?: string | null;
  translation?: string | null;
  recommended_count: number;
  why_this_tasbeeh?: string;
};

type VerseTasbeehPanelProps = {
  surahNum: number;
  ayahNum: number;
  translation: string;
};

export default function VerseTasbeehPanel({
  surahNum,
  ayahNum,
  translation,
}: VerseTasbeehPanelProps) {
  const fab = useTasbeehFabOptional();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<VerseTasbeeh | VerseTasbeehSuggestion | null>(
    null
  );
  const [starting, setStarting] = useState(false);

  const fetchTasbeeh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const { getVerseTasbeehForVerse } = await import("@/lib/supabase/getVerseTasbeehForVerse");
      const cached = await getVerseTasbeehForVerse(supabase, surahNum, ayahNum);
      if (cached) {
        setSuggestion(cached);
        return;
      }

      const res = await fetch("/api/claude/verse-tasbeeh", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ surahNum, ayahNum, translation }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not get tasbeeh");
      setSuggestion(data as VerseTasbeehSuggestion);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [surahNum, ayahNum, translation]);

  const startCounting = async () => {
    if (!suggestion || !fab) return;
    setStarting(true);
    try {
      const user = await getCurrentUser();
      const arabic = suggestion.tasbeeh_arabic;
      const name = suggestion.tasbeeh_name;
      const count = suggestion.recommended_count;
      const transliteration =
        "transliteration" in suggestion ? suggestion.transliteration : null;

      if (user) {
        const supabase = createBrowserSupabaseClient();
        const row = await createTasbeeh(supabase, {
          user_id: user.id,
          name,
          arabic,
          transliteration,
          translation: "translation" in suggestion ? suggestion.translation : null,
          target_count: count,
          verse_reference: `${surahNum}:${ayahNum}`,
          surah_num: surahNum,
          ayah_num: ayahNum,
          category: "custom",
          is_daily: false,
          date: todayDateString(),
        });
        fab.loadTasbeeh({
          id: row.id,
          name: row.name,
          arabic: row.arabic ?? arabic,
          transliteration: row.transliteration,
          target_count: row.target_count,
          current_count: 0,
        });
      } else {
        fab.loadTasbeeh({
          name,
          arabic,
          transliteration,
          target_count: count,
          current_count: 0,
        });
      }
    } finally {
      setStarting(false);
    }
  };

  const arabic = suggestion?.tasbeeh_arabic;
  const name = suggestion?.tasbeeh_name;
  const recCount = suggestion?.recommended_count ?? 33;

  return (
    <div className="space-y-3">
      {!suggestion && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="border border-gold/40 text-navy hover:bg-gold/10 w-full sm:w-auto"
          disabled={loading}
          onClick={() => void fetchTasbeeh()}
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Finding tasbeeh…
            </>
          ) : (
            <>📿 Get Tasbeeh for this verse</>
          )}
        </Button>
      )}

      {error && <p className="text-sm text-red-600">{error}</p>}

      {suggestion && arabic && (
        <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark">
            Tasbeeh for this verse
          </p>
          <p className="font-arabic text-2xl text-navy text-right" dir="rtl">
            {arabic}
          </p>
          <p className="text-sm text-navy">
            {name} × {recCount}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={starting || !fab} onClick={() => void startCounting()}>
              Start counting →
            </Button>
            <Link
              href="/tasbeeh"
              className="inline-flex items-center text-sm font-medium text-navy-light hover:text-gold-dark"
            >
              Open full counter
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
