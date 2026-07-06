"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import LogReadingTab from "@/components/reading/LogReadingTab";
import DailySurahsTab from "@/components/reading/DailySurahsTab";
import ProgressTab from "@/components/reading/ProgressTab";
import HistoryTab from "@/components/reading/HistoryTab";
import { useReadingNotifications } from "@/hooks/useReadingNotifications";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import { getReadingProgress } from "@/lib/supabase/readingQueries";
import type {
  DailySurahTracker,
  PhysicalReadingLog,
  QuranReadingProgress,
  Surah,
  SurahStreak,
} from "@/types";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "log" as const, label: "Log Reading", icon: "📖" },
  { id: "daily" as const, label: "Daily Surahs", icon: "🌟" },
  { id: "progress" as const, label: "Progress", icon: "📊" },
  { id: "history" as const, label: "History", icon: "📅" },
];

export type ReadingViewProps = {
  userId: string;
  surahs: Surah[];
  initialProgress: QuranReadingProgress;
  initialTodayLogs: PhysicalReadingLog[];
  initialRecentLogs: PhysicalReadingLog[];
  initialAllLogs: PhysicalReadingLog[];
  initialMonthLogs: PhysicalReadingLog[];
  initialStreaks: SurahStreak[];
  initialTodayTracker: DailySurahTracker[];
  initialMonthTracker: DailySurahTracker[];
};

export default function ReadingView({
  userId,
  surahs,
  initialProgress,
  initialTodayLogs,
  initialRecentLogs,
  initialAllLogs,
  initialMonthLogs,
  initialStreaks,
  initialTodayTracker,
  initialMonthTracker,
}: ReadingViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("log");
  const [progress, setProgress] = useState(initialProgress);
  const [todayLogs, setTodayLogs] = useState(initialTodayLogs);
  const [recentLogs, setRecentLogs] = useState(initialRecentLogs);
  const [allLogs, setAllLogs] = useState(initialAllLogs);
  const [monthLogs, setMonthLogs] = useState(initialMonthLogs);
  const [streaks, setStreaks] = useState(initialStreaks);
  const [todayTracker, setTodayTracker] = useState(initialTodayTracker);
  const [monthTracker, setMonthTracker] = useState(initialMonthTracker);

  const { permission, requestPermission } = useReadingNotifications();

  useEffect(() => {
    if (permission === "default") {
      void requestPermission();
    }
  }, [permission, requestPermission]);

  const refreshProgress = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    const p = await getReadingProgress(supabase, userId);
    setProgress(p);
  }, [userId]);

  const handleAllLogsChange = (logs: PhysicalReadingLog[]) => {
    setAllLogs(logs);
    setMonthLogs(logs.filter((l) => {
      const d = new Date(l.read_date);
      const now = new Date();
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }));
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <header className="mb-6 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-navy">Quran Reading</h1>
        <p className="text-sm text-navy-light mt-1">Physical & digital reading tracker</p>
      </header>

      <div className="rounded-xl border border-cream-dark bg-white overflow-hidden mb-6">
        <div className="flex border-b border-cream-dark overflow-x-auto">
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative flex-1 min-w-[72px] flex flex-col sm:flex-row items-center justify-center gap-0.5 sm:gap-1.5 px-1 sm:px-2 py-3 text-[10px] sm:text-xs font-medium transition-colors",
                activeTab === id
                  ? "text-navy"
                  : "text-navy-light hover:text-navy hover:bg-cream/50"
              )}
            >
              <span className="text-base sm:text-sm">{icon}</span>
              <span className="hidden xs:inline sm:inline leading-tight text-center">{label}</span>
              {activeTab === id && (
                <motion.div
                  layoutId="reading-tab-indicator"
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-gold"
                />
              )}
            </button>
          ))}
        </div>

        <div className="p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === "log" && (
                <LogReadingTab
                  userId={userId}
                  surahs={surahs}
                  todayLogs={todayLogs}
                  onLogsChange={(logs) => {
                    setTodayLogs(logs);
                    setRecentLogs((prev) => {
                      const newIds = new Set(logs.map((l) => l.id));
                      const merged = [...logs, ...prev.filter((l) => !newIds.has(l.id))];
                      return merged.slice(0, 30);
                    });
                    setAllLogs((prev) => {
                      const newIds = new Set(logs.map((l) => l.id));
                      return [...logs, ...prev.filter((l) => !newIds.has(l.id))];
                    });
                    setMonthLogs((prev) => {
                      const newIds = new Set(logs.map((l) => l.id));
                      return [...logs, ...prev.filter((l) => !newIds.has(l.id))];
                    });
                  }}
                  onProgressRefresh={() => void refreshProgress()}
                  onSwitchTab={() => setActiveTab("progress")}
                />
              )}

              {activeTab === "daily" && (
                <DailySurahsTab
                  userId={userId}
                  surahs={surahs}
                  streaks={streaks}
                  todayTracker={todayTracker}
                  onStreaksChange={setStreaks}
                  onTrackerChange={(tracker) => {
                    setTodayTracker(tracker);
                    setMonthTracker((prev) => {
                      const ids = new Set(tracker.map((t) => t.id));
                      return [...tracker, ...prev.filter((t) => !ids.has(t.id))];
                    });
                  }}
                  onProgressRefresh={() => void refreshProgress()}
                />
              )}

              {activeTab === "progress" && (
                <ProgressTab
                  progress={progress}
                  allLogs={allLogs}
                  surahs={surahs}
                  monthLogs={monthLogs}
                />
              )}

              {activeTab === "history" && (
                <HistoryTab
                  userId={userId}
                  recentLogs={recentLogs}
                  monthLogs={monthLogs}
                  monthTracker={monthTracker}
                  onLogsChange={handleAllLogsChange}
                  onRecentChange={setRecentLogs}
                  onProgressRefresh={() => void refreshProgress()}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
