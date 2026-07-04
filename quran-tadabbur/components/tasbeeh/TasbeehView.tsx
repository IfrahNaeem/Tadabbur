"use client";

import { useCallback, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import TasbeehCounterTab from "@/components/tasbeeh/TasbeehCounterTab";
import TasbeehTrackerTab from "@/components/tasbeeh/TasbeehTrackerTab";
import type { DailyLogSummary } from "@/lib/supabase/tasbeehQueries";
import type { Tasbeeh } from "@/types";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "counter" as const, label: "Counter", icon: "📿" },
  { id: "tracker" as const, label: "Tracker", icon: "📊" },
];

export type TasbeehViewProps = {
  userId: string;
  initialDailyTasbeeh: Tasbeeh[];
  initialCounterRows: Tasbeeh[];
  initialCustomRows: Tasbeeh[];
  weeklyLogs: { date: string; total: number }[];
  history: DailyLogSummary[];
  streak: { current: number; best: number };
};

export default function TasbeehView({
  userId,
  initialDailyTasbeeh,
  initialCounterRows,
  initialCustomRows,
  weeklyLogs,
  history,
  streak,
}: TasbeehViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("counter");
  const [dailyTasbeeh, setDailyTasbeeh] = useState(initialDailyTasbeeh);
  const [counterRows, setCounterRows] = useState(initialCounterRows);
  const [customRows, setCustomRows] = useState(initialCustomRows);

  const refreshDaily = useCallback(async () => {
    const { createBrowserSupabaseClient, getTodaysTasbeeh } = await import("@/lib/supabase");
    const supabase = createBrowserSupabaseClient();
    const rows = await getTodaysTasbeeh(supabase, userId);
    setDailyTasbeeh(rows);
  }, [userId]);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <header className="mb-6 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-navy">Tasbeeh</h1>
        <p className="text-sm text-navy-light mt-1">Counter & daily tracker</p>
      </header>

      <div className="rounded-xl border border-cream-dark bg-white overflow-hidden mb-6">
        <div className="flex border-b border-cream-dark">
          {TABS.map(({ id, label, icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative flex-1 flex items-center justify-center gap-1.5 px-2 py-3.5 text-xs sm:text-sm font-medium transition-colors",
                activeTab === id
                  ? "text-navy"
                  : "text-navy-light hover:text-navy hover:bg-cream/50"
              )}
            >
              <span>{icon}</span>
              <span className="hidden sm:inline">{label}</span>
              {activeTab === id && (
                <motion.div
                  layoutId="tasbeeh-tab-indicator"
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
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === "counter" && (
                <TasbeehCounterTab
                  userId={userId}
                  counterRows={counterRows}
                  customRows={customRows}
                  onProgressSaved={() => void refreshDaily()}
                  onRowsChange={(counter, custom) => {
                    setCounterRows(counter);
                    setCustomRows(custom);
                  }}
                />
              )}
              {activeTab === "tracker" && (
                <TasbeehTrackerTab
                  dailyTasbeeh={dailyTasbeeh}
                  weeklyLogs={weeklyLogs}
                  history={history}
                  streak={streak}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
