"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import DuaCard from "@/components/adhkar/DuaCard";
import DisplayOptionsBar from "@/components/adhkar/DisplayOptionsBar";
import AdhkarCelebration from "@/components/adhkar/AdhkarCelebration";
import AdhkarStatsSection from "@/components/adhkar/AdhkarStatsSection";
import {
  categoryLabel,
  categoryStatusText,
  formatAdhkarDate,
  getDefaultAdhkarTab,
  loadDisplayOptions,
  saveDisplayOptions,
  showAdhkarCelebration,
  type AdhkarDisplayOptions,
  type AdhkarTab,
} from "@/lib/adhkar";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import {
  getTodaysDuasWithProgress,
  incrementDuaCount,
  markAllCategoryComplete,
  markDuaComplete,
  refreshAdhkarCompletion,
  setDuaCount,
  toggleDuaComplete,
  type AdhkarDayHistory,
} from "@/lib/supabase/duaQueries";
import { cn } from "@/lib/utils";
import type { AdhkarCompletion, AdhkarStreaks, DuaWithProgress } from "@/types";

const TABS: { id: AdhkarTab; label: string; icon: string }[] = [
  { id: "morning", label: "Morning", icon: "🌅" },
  { id: "evening", label: "Evening", icon: "🌙" },
];

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2.5 rounded-full bg-cream-dark overflow-hidden">
      <motion.div
        className="h-full rounded-full bg-gold"
        initial={{ width: 0 }}
        animate={{ width: `${pct}%` }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
    </div>
  );
}

export type AdhkarViewProps = {
  userId: string;
  initialMorning: DuaWithProgress[];
  initialEvening: DuaWithProgress[];
  initialCompletion: AdhkarCompletion | null;
  initialStreaks: AdhkarStreaks;
  initialHistory: AdhkarDayHistory[];
  consistencyPct: number;
};

export default function AdhkarView({
  userId,
  initialMorning,
  initialEvening,
  initialCompletion,
  initialStreaks,
  initialHistory,
  consistencyPct,
}: AdhkarViewProps) {
  const [activeTab, setActiveTab] = useState<AdhkarTab>(() => getDefaultAdhkarTab());
  const [morningItems, setMorningItems] = useState(initialMorning);
  const [eveningItems, setEveningItems] = useState(initialEvening);
  const [completion, setCompletion] = useState(initialCompletion);
  const [streaks, setStreaks] = useState(initialStreaks);
  const [display, setDisplay] = useState<AdhkarDisplayOptions>(loadDisplayOptions);
  const [celebration, setCelebration] = useState<{
    open: boolean;
    tab: AdhkarTab;
    streak: number;
  }>({ open: false, tab: "morning", streak: 0 });
  const [markingAll, setMarkingAll] = useState(false);

  useEffect(() => {
    saveDisplayOptions(display);
  }, [display]);

  const todayLabel = formatAdhkarDate();

  const morningCompleted = morningItems.filter((d) => d.progress?.completed).length;
  const eveningCompleted = eveningItems.filter((d) => d.progress?.completed).length;

  const activeItems = activeTab === "morning" ? morningItems : eveningItems;
  const activeCompleted =
    activeTab === "morning" ? morningCompleted : eveningCompleted;
  const activeTotal = activeItems.length;
  const activeStreak =
    activeTab === "morning"
      ? streaks.morning_current_streak
      : streaks.evening_current_streak;

  const hasAudio = useMemo(
    () => [...morningItems, ...eveningItems].some((d) => Boolean(d.audio_url)),
    [morningItems, eveningItems]
  );

  const maybeCelebrate = useCallback(
    (tab: AdhkarTab, updatedCompletion: AdhkarCompletion | null, updatedStreaks: AdhkarStreaks) => {
      const justCompleted =
        tab === "morning"
          ? updatedCompletion?.morning_completed && !completion?.morning_completed
          : updatedCompletion?.evening_completed && !completion?.evening_completed;

      if (justCompleted) {
        const streak =
          tab === "morning"
            ? updatedStreaks.morning_current_streak
            : updatedStreaks.evening_current_streak;
        void showAdhkarCelebration();
        setCelebration({ open: true, tab, streak });
      }
    },
    [completion]
  );

  const refreshCategory = useCallback(
    async (tab: AdhkarTab) => {
      const supabase = createBrowserSupabaseClient();
      const items = await getTodaysDuasWithProgress(supabase, userId, tab);
      if (tab === "morning") setMorningItems(items);
      else setEveningItems(items);
      return items;
    },
    [userId]
  );

  const afterDuaUpdate = useCallback(
    async (tab: AdhkarTab) => {
      const supabase = createBrowserSupabaseClient();
      await refreshCategory(tab);
      const updatedCompletion = await refreshAdhkarCompletion(supabase, userId, tab);
      const { data: updatedStreaks } = await supabase
        .from("adhkar_streaks")
        .select("*")
        .eq("user_id", userId)
        .single();

      if (updatedCompletion) setCompletion(updatedCompletion);
      if (updatedStreaks) {
        setStreaks(updatedStreaks);
        maybeCelebrate(tab, updatedCompletion, updatedStreaks);
      }
    },
    [userId, refreshCategory, maybeCelebrate]
  );

  const handleIncrement = async (duaId: string, repeatCount: number) => {
    const supabase = createBrowserSupabaseClient();
    await incrementDuaCount(supabase, userId, duaId, repeatCount);
    await afterDuaUpdate(activeTab);
  };

  const handleSetCount = async (duaId: string, count: number, repeatCount: number) => {
    const supabase = createBrowserSupabaseClient();
    await setDuaCount(supabase, userId, duaId, count, repeatCount);
    await afterDuaUpdate(activeTab);
  };

  const handleToggleComplete = async (
    duaId: string,
    repeatCount: number,
    isCompleted: boolean
  ) => {
    const supabase = createBrowserSupabaseClient();
    await toggleDuaComplete(supabase, userId, duaId, repeatCount, isCompleted);
    await afterDuaUpdate(activeTab);
  };

  const handleMarkRead = async (duaId: string, repeatCount: number) => {
    const supabase = createBrowserSupabaseClient();
    await markDuaComplete(supabase, userId, duaId, repeatCount);
    await afterDuaUpdate(activeTab);
  };

  const handleMarkAll = async () => {
    setMarkingAll(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const { items, completion: updatedCompletion, streaks: updatedStreaks } =
        await markAllCategoryComplete(supabase, userId, activeTab);

      if (activeTab === "morning") setMorningItems(items);
      else setEveningItems(items);
      if (updatedCompletion) setCompletion(updatedCompletion);

      setStreaks(updatedStreaks);
      const wasDone =
        activeTab === "morning"
          ? completion?.morning_completed
          : completion?.evening_completed;
      const isNowDone =
        activeTab === "morning"
          ? updatedCompletion?.morning_completed
          : updatedCompletion?.evening_completed;

      if (!wasDone && isNowDone) {
        void showAdhkarCelebration();
        setCelebration({
          open: true,
          tab: activeTab,
          streak:
            activeTab === "morning"
              ? updatedStreaks.morning_current_streak
              : updatedStreaks.evening_current_streak,
        });
      }
    } finally {
      setMarkingAll(false);
    }
  };

  const allActiveComplete =
    activeTotal > 0 && activeItems.every((d) => d.progress?.completed);

  return (
    <div className="max-w-2xl mx-auto space-y-6 pb-12">
      {/* Header */}
      <header className="rounded-2xl border border-cream-dark bg-gradient-to-br from-navy to-navy-light text-cream overflow-hidden shadow-lg">
        <div className="px-6 py-8 text-center space-y-2">
          <p className="font-arabic text-3xl text-gold" dir="rtl" lang="ar">
            الأذكار
          </p>
          <h1 className="text-2xl font-bold">Daily Adhkar</h1>
          <p className="text-sm text-cream/80">Morning & Evening Duas</p>
        </div>

        <div className="flex border-t border-gold/20">
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative flex-1 flex items-center justify-center gap-2 py-3.5 text-sm font-medium transition-colors",
                activeTab === id ? "text-gold bg-navy-dark/40" : "text-cream/70 hover:text-cream"
              )}
            >
              <span>{icon}</span>
              <span>{label}</span>
              {activeTab === id && (
                <motion.div
                  layoutId="adhkar-tab-indicator"
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-gold"
                />
              )}
            </button>
          ))}
        </div>

        <div className="px-6 py-4 bg-navy-dark/30 space-y-1 text-sm">
          <p className="text-cream/90">Today: {todayLabel}</p>
          <p className="text-cream/80">
            {categoryStatusText(
              "morning",
              morningCompleted,
              morningItems.length,
              morningItems.length > 0 && morningCompleted === morningItems.length
            )}
          </p>
          <p className="text-cream/80">
            {categoryStatusText(
              "evening",
              eveningCompleted,
              eveningItems.length,
              eveningItems.length > 0 && eveningCompleted === eveningItems.length
            )}
          </p>
        </div>
      </header>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.2 }}
          className="space-y-5"
        >
          {/* Progress */}
          <div className="rounded-xl border border-cream-dark bg-white p-4 space-y-3 shadow-sm">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-navy">
                {categoryLabel(activeTab)} — {activeCompleted} of {activeTotal} completed
              </span>
              <span className="text-navy-light">
                {activeTotal > 0 ? Math.round((activeCompleted / activeTotal) * 100) : 0}%
              </span>
            </div>
            <ProgressBar value={activeCompleted} max={activeTotal} />
            <p className="text-sm text-gold-dark font-medium">
              🔥 {activeTab === "morning" ? "Morning" : "Evening"} streak: {activeStreak} day
              {activeStreak !== 1 ? "s" : ""}
            </p>
            {activeTab === "evening" && (
              <p className="text-xs text-navy-light italic">
                Best time: After Asr until Maghrib
              </p>
            )}
          </div>

          <DisplayOptionsBar
            options={display}
            onChange={setDisplay}
            hasAudio={hasAudio}
          />

          {/* Dua cards */}
          <div className="space-y-4">
            {activeItems.map((dua, i) => (
              <DuaCard
                key={dua.id}
                dua={dua}
                index={i}
                total={activeTotal}
                display={display}
                onIncrement={handleIncrement}
                onSetCount={handleSetCount}
                onToggleComplete={handleToggleComplete}
                onMarkRead={handleMarkRead}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => void handleMarkAll()}
            disabled={markingAll || allActiveComplete}
            className={cn(
              "w-full rounded-xl py-3.5 text-sm font-semibold transition-colors",
              allActiveComplete
                ? "bg-green-50 text-green-700 border border-green-200 cursor-default"
                : "bg-navy text-cream hover:bg-navy-light disabled:opacity-60"
            )}
          >
            {allActiveComplete
              ? `✅ All ${activeTab === "morning" ? "Morning" : "Evening"} Adhkar Complete`
              : markingAll
                ? "Saving..."
                : `✅ Mark All ${activeTab === "morning" ? "Morning" : "Evening"} Adhkar Complete`}
          </button>
        </motion.div>
      </AnimatePresence>

      <AdhkarStatsSection
        streaks={streaks}
        history={initialHistory}
        consistencyPct={consistencyPct}
      />

      <AdhkarCelebration
        open={celebration.open}
        tab={celebration.tab}
        streak={celebration.streak}
        onClose={() => setCelebration((c) => ({ ...c, open: false }))}
      />
    </div>
  );
}
