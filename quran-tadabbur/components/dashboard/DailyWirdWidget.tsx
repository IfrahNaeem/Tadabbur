"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  formatShortTime,
  isFriday,
  showReadingCelebration,
  TRACKED_SURAHS,
} from "@/lib/reading";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import { markSurahAsRead } from "@/lib/supabase/readingQueries";
import type { DailySurahTracker, Surah } from "@/types";
import { cn } from "@/lib/utils";

export type DailyWirdWidgetProps = {
  userId: string;
  surahs: Surah[];
  todayTracker: DailySurahTracker[];
  todayAyahs: number;
};

export default function DailyWirdWidget({
  userId,
  surahs,
  todayTracker: initialTracker,
  todayAyahs: initialAyahs,
}: DailyWirdWidgetProps) {
  const [tracker, setTracker] = useState(initialTracker);
  const [todayAyahs, setTodayAyahs] = useState(initialAyahs);
  const [loading, setLoading] = useState<number | null>(null);

  const trackerMap = new Map(tracker.map((t) => [t.surah_num, t]));

  const handleMarkRead = async (surahNum: number) => {
    const meta = TRACKED_SURAHS.find((s) => s.surahNum === surahNum);
    const surah = surahs.find((s) => s.number === surahNum);
    if (!meta || !surah) return;
    if (meta.frequency === "friday" && !isFriday()) return;

    setLoading(surahNum);
    try {
      const supabase = createBrowserSupabaseClient();
      const { tracker: row } = await markSurahAsRead(supabase, userId, surah, {
        surahArabic: meta.arabic,
        frequency: meta.frequency,
      });
      setTracker((prev) => [...prev.filter((t) => t.surah_num !== surahNum), row]);
      setTodayAyahs((n) => n + surah.numberOfAyahs);
      await showReadingCelebration();
    } finally {
      setLoading(null);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut", delay: 0.08 }}
      className="rounded-2xl border border-cream-dark bg-white shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-cream-dark bg-cream/40">
        <h2 className="text-lg font-semibold text-navy">📖 Today&apos;s Wird</h2>
      </div>

      <ul className="divide-y divide-cream-dark">
        {TRACKED_SURAHS.map((meta) => {
          const row = trackerMap.get(meta.surahNum);
          const completed = row?.is_completed ?? false;
          const kahfFriday = meta.frequency === "friday";
          const kahfDisabled = kahfFriday && !isFriday();

          return (
            <li
              key={meta.surahNum}
              className="px-5 py-3 flex items-center justify-between gap-3 text-sm"
            >
              <span className="text-navy min-w-0 truncate">
                <span className="font-arabic mr-1.5">{meta.icon}</span>
                {meta.name}
              </span>

              <div className="shrink-0 flex items-center gap-2">
                {kahfDisabled ? (
                  <span className="text-xs text-navy-light">⭐ Friday only</span>
                ) : completed ? (
                  <span className="text-xs text-emerald-600 font-medium">
                    ✅
                    {row?.completed_at
                      ? ` Read at ${formatShortTime(row.completed_at)}`
                      : " Read"}
                  </span>
                ) : (
                  <>
                    <span className="text-navy-light">○</span>
                    <button
                      type="button"
                      disabled={loading === meta.surahNum}
                      onClick={() => void handleMarkRead(meta.surahNum)}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors",
                        "border-gold/40 text-gold-dark hover:bg-gold/10 disabled:opacity-50"
                      )}
                    >
                      {loading === meta.surahNum ? "…" : "Mark Read"}
                    </button>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="px-5 py-4 border-t border-cream-dark bg-cream/30 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium text-navy">
          Today&apos;s ayahs: <span className="text-gold-dark">{todayAyahs}</span>
        </p>
        <Link
          href="/reading"
          className="text-sm font-semibold text-gold-dark hover:text-gold"
        >
          Log more reading →
        </Link>
      </div>
    </motion.section>
  );
}
