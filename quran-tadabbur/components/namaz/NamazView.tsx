"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import TodayTab from "@/components/namaz/TodayTab";
import QazaTab from "@/components/namaz/QazaTab";
import HistoryTab from "@/components/namaz/HistoryTab";
import StatsTab from "@/components/namaz/StatsTab";
import type { DayPrayerSummary, NamazStats } from "@/lib/supabase/namazQueries";
import type { NamazTracker, QazaDebt } from "@/types";
import { cn } from "@/lib/utils";

const TABS = [
  { id: "today" as const, label: "Today" },
  { id: "qaza" as const, label: "Qaza" },
  { id: "history" as const, label: "History" },
  { id: "stats" as const, label: "Stats" },
];

export type NamazViewProps = {
  userId: string;
  initialPrayers: NamazTracker[];
  initialDebt: QazaDebt[];
  history: DayPrayerSummary[];
  stats: NamazStats;
  city: string;
  country: string;
};

export default function NamazView({
  userId,
  initialPrayers,
  initialDebt,
  history,
  stats,
  city: initialCity,
  country: initialCountry,
}: NamazViewProps) {
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]["id"]>("today");
  const [prayers, setPrayers] = useState(initialPrayers);
  const [debt, setDebt] = useState(initialDebt);
  const [city, setCity] = useState(initialCity);
  const [country, setCountry] = useState(initialCountry);

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <header className="mb-6 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-navy">🕌 Salah Tracker</h1>
        <p className="text-sm text-navy-light mt-1">Track your prayers. Clear your debt.</p>
      </header>

      <div className="rounded-xl border border-cream-dark bg-white overflow-hidden">
        <div className="flex border-b border-cream-dark overflow-x-auto">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative shrink-0 flex-1 px-3 py-3.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap",
                activeTab === id
                  ? "text-navy"
                  : "text-navy-light hover:text-navy hover:bg-cream/50"
              )}
            >
              {label}
              {activeTab === id && (
                <motion.div
                  layoutId="namaz-tab-indicator"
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
              {activeTab === "today" && (
                <TodayTab
                  userId={userId}
                  initialPrayers={prayers}
                  city={city}
                  country={country}
                  onPrayersChange={setPrayers}
                  onLocationChange={(c, co) => {
                    setCity(c);
                    setCountry(co);
                  }}
                />
              )}
              {activeTab === "qaza" && (
                <QazaTab userId={userId} initialDebt={debt} onDebtChange={setDebt} />
              )}
              {activeTab === "history" && (
                <HistoryTab history={history} currentStreak={stats.currentStreak} />
              )}
              {activeTab === "stats" && <StatsTab stats={stats} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
