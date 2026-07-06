"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import Button from "@/components/ui/Button";
import AddCustomSurahModal from "@/components/reading/AddCustomSurahModal";
import {
  daysUntilFriday,
  formatReadingDate,
  formatShortTime,
  getTrackedSurahMeta,
  isFriday,
  showReadingCelebration,
  todayDateString,
  TRACKED_SURAHS,
  type TrackedSurahMeta,
} from "@/lib/reading";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import {
  addCustomTrackedSurah,
  markSurahAsRead,
} from "@/lib/supabase/readingQueries";
import type { DailySurahTracker, Surah, SurahStreak, SurahTrackFrequency } from "@/types";
import { cn } from "@/lib/utils";

type DailySurahsTabProps = {
  userId: string;
  surahs: Surah[];
  streaks: SurahStreak[];
  todayTracker: DailySurahTracker[];
  onStreaksChange: (streaks: SurahStreak[]) => void;
  onTrackerChange: (tracker: DailySurahTracker[]) => void;
  onProgressRefresh: () => void;
};

function streakFlames(count: number): string {
  return "🔥".repeat(Math.min(count, 12)) + (count > 12 ? ` +${count - 12}` : "");
}

function fridayMarks(count: number): string {
  return "✅".repeat(Math.min(count, 8)) + (count > 8 ? ` +${count - 8}` : "");
}

export default function DailySurahsTab({
  userId,
  surahs,
  streaks,
  todayTracker,
  onStreaksChange,
  onTrackerChange,
  onProgressRefresh,
}: DailySurahsTabProps) {
  const today = todayDateString();
  const [loadingSurah, setLoadingSurah] = useState<number | null>(null);
  const [celebration, setCelebration] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const streakMap = useMemo(
    () => new Map(streaks.map((s) => [s.surah_num, s])),
    [streaks]
  );

  const trackerMap = useMemo(
    () => new Map(todayTracker.map((t) => [t.surah_num, t])),
    [todayTracker]
  );

  const customStreaks = useMemo(() => {
    const defaultNums = new Set(TRACKED_SURAHS.map((s) => s.surahNum));
    return streaks.filter((s) => !defaultNums.has(s.surah_num));
  }, [streaks]);

  const allTracked: TrackedSurahMeta[] = useMemo(() => {
    const extras = customStreaks.map((s) => {
      const surah = surahs.find((x) => x.number === s.surah_num);
      const tracker = todayTracker.find((t) => t.surah_num === s.surah_num);
      return {
        surahNum: s.surah_num,
        name: s.surah_name,
        arabic: surah?.name ?? s.surah_name,
        englishName: s.surah_name,
        ayahCount: surah?.numberOfAyahs ?? 0,
        frequency: (tracker?.frequency ?? "daily") as SurahTrackFrequency,
        icon: "📿",
      };
    });
    return [...TRACKED_SURAHS, ...extras];
  }, [customStreaks, surahs, todayTracker]);

  const handleMarkRead = async (meta: TrackedSurahMeta) => {
    const surah = surahs.find((s) => s.number === meta.surahNum);
    if (!surah) return;
    if (meta.frequency === "friday" && !isFriday()) return;

    setLoadingSurah(meta.surahNum);
    try {
      const supabase = createBrowserSupabaseClient();
      const { tracker, streak } = await markSurahAsRead(supabase, userId, surah, {
        surahArabic: meta.arabic,
        frequency: meta.frequency,
      });

      onTrackerChange([
        ...todayTracker.filter((t) => t.surah_num !== meta.surahNum),
        tracker,
      ]);
      onStreaksChange([
        ...streaks.filter((s) => s.surah_num !== meta.surahNum),
        streak,
      ]);
      onProgressRefresh();
      setCelebration("MashaAllah! ✨");
      await showReadingCelebration();
      setTimeout(() => setCelebration(null), 2500);
    } finally {
      setLoadingSurah(null);
    }
  };

  const handleAddCustom = async (surah: Surah, frequency: SurahTrackFrequency) => {
    const supabase = createBrowserSupabaseClient();
    const streak = await addCustomTrackedSurah(supabase, userId, surah, frequency);
    onStreaksChange([...streaks, streak]);
  };

  const renderCard = (meta: TrackedSurahMeta) => {
    const streak = streakMap.get(meta.surahNum);
    const tracker = trackerMap.get(meta.surahNum);
    const completed = tracker?.is_completed ?? false;
    const isKahf = meta.frequency === "friday";
    const kahfDisabled = isKahf && !isFriday();
    const freqLabel =
      meta.frequency === "friday" ? "Every Friday" : meta.frequency === "weekly" ? "Weekly" : "Read Daily";

    return (
      <div
        key={meta.surahNum}
        className={cn(
          "rounded-2xl border p-5 space-y-3 transition-opacity",
          kahfDisabled ? "border-cream-dark bg-cream/40 opacity-75" : "border-cream-dark bg-white"
        )}
      >
        <div className="text-center">
          <p className="font-arabic text-3xl text-navy leading-relaxed">{meta.arabic}</p>
          <h3 className="font-bold text-navy mt-1">Surah {meta.name}</h3>
          <p className="text-xs text-navy-light">
            Surah {meta.surahNum} • {meta.ayahCount} Ayahs
          </p>
        </div>

        <p className="text-xs text-center text-gold-dark font-medium">📅 {freqLabel}</p>

        {meta.hadith && (
          <p className="text-xs text-navy-light italic text-center leading-relaxed">
            💡 &ldquo;{meta.hadith}&rdquo;
            {meta.hadithSource && <span className="block mt-1 not-italic">— {meta.hadithSource}</span>}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg bg-cream/60 py-2">
            <p className="text-navy-light">🔥 Streak</p>
            <p className="font-bold text-navy">{streak?.current_streak ?? 0} days</p>
          </div>
          <div className="rounded-lg bg-cream/60 py-2">
            <p className="text-navy-light">🏆 Best</p>
            <p className="font-bold text-navy">{streak?.best_streak ?? 0}</p>
          </div>
          <div className="rounded-lg bg-cream/60 py-2">
            <p className="text-navy-light">✅ Total</p>
            <p className="font-bold text-navy">{streak?.total_completions ?? 0}</p>
          </div>
        </div>

        {isKahf && kahfDisabled && (
          <p className="text-xs text-center text-navy-light">
            Available on Friday — in {daysUntilFriday()} days
            {streak?.last_completed && (
              <span className="block mt-1">
                Last read: {formatReadingDate(streak.last_completed)} ✅
              </span>
            )}
          </p>
        )}

        <p className="text-sm text-center text-navy">
          Today:{" "}
          {completed ? (
            <span className="text-emerald-600 font-medium">
              ✅ Read{tracker?.completed_at ? ` at ${formatShortTime(tracker.completed_at)}` : ""}
            </span>
          ) : (
            <span className="text-navy-light">○ Not yet</span>
          )}
        </p>

        <div className="flex flex-col gap-2">
          <Button
            type="button"
            variant={completed ? "ghost" : "primary"}
            className={cn("w-full", completed && "bg-emerald-100 text-emerald-800 hover:bg-emerald-100")}
            disabled={completed || kahfDisabled || loadingSurah === meta.surahNum}
            onClick={() => void handleMarkRead(meta)}
          >
            {completed ? "✓ Completed" : loadingSurah === meta.surahNum ? "Saving…" : "✓ Mark as Read Today"}
          </Button>
          <Link
            href={`/surah/${meta.surahNum}`}
            className="text-center text-sm text-gold-dark hover:underline"
          >
            📖 Read digitally →
          </Link>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <header className="text-center">
        <h2 className="text-xl font-bold text-navy">Your Daily Wird</h2>
        <p className="text-sm text-navy-light">Daily Quran routine</p>
        <p className="text-sm font-medium text-navy mt-2">{formatReadingDate(today)}</p>
      </header>

      {isFriday() && (
        <div className="rounded-2xl bg-gradient-to-r from-gold/20 to-gold/5 border border-gold/30 p-4 text-center">
          <p className="font-bold text-navy">🌟 Today is Friday — Jummah Mubarak!</p>
          <p className="text-sm text-navy-light mt-1">Don&apos;t forget Surah Al-Kahf today</p>
        </div>
      )}

      {celebration && (
        <motion.p
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-center text-xl font-bold text-gold"
        >
          {celebration}
        </motion.p>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {TRACKED_SURAHS.map(renderCard)}
      </div>

      {customStreaks.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {customStreaks.map((s) => {
            const meta = allTracked.find((m) => m.surahNum === s.surah_num);
            return meta ? renderCard(meta) : null;
          })}
        </div>
      )}

      {/* Streaks overview */}
      <section className="rounded-2xl border border-cream-dark bg-white p-5">
        <h3 className="font-semibold text-navy mb-4">Your Wird Streaks</h3>
        <ul className="space-y-3">
          {allTracked.map((meta) => {
            const streak = streakMap.get(meta.surahNum);
            const count = streak?.current_streak ?? 0;
            const display =
              meta.frequency === "friday"
                ? fridayMarks(streak?.total_completions ?? 0)
                : streakFlames(count);
            return (
              <li key={meta.surahNum} className="flex items-center gap-3 text-sm">
                <span className="w-16 shrink-0 font-arabic text-navy">{meta.icon}</span>
                <span className="w-24 shrink-0 text-navy">{meta.name}</span>
                <span className="flex-1 truncate text-xs">{display || "—"}</span>
                <span className="text-navy-light shrink-0">
                  {meta.frequency === "friday"
                    ? `${streak?.total_completions ?? 0} Fridays`
                    : `${count} days`}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      <Button type="button" variant="secondary" className="w-full" onClick={() => setModalOpen(true)}>
        + Add another Surah to track
      </Button>

      <AddCustomSurahModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        surahs={surahs}
        existingSurahNums={streaks.map((s) => s.surah_num)}
        onAdd={handleAddCustom}
      />
    </div>
  );
}
