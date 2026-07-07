"use client";

import { useMemo } from "react";
import { motion } from "framer-motion";
import type { AdhkarStreaks } from "@/types";
import type { AdhkarDayHistory } from "@/lib/supabase/duaQueries";

type AdhkarStatsSectionProps = {
  streaks: AdhkarStreaks;
  history: AdhkarDayHistory[];
  consistencyPct: number;
};

export default function AdhkarStatsSection({
  streaks,
  history,
  consistencyPct,
}: AdhkarStatsSectionProps) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const daysInMonth = new Date(year, month, 0).getDate();
  const todayDay = now.getDate();

  const historyByDate = useMemo(
    () => new Map(history.map((row) => [row.date, row])),
    [history]
  );

  const totalCompletions =
    streaks.total_morning_completions + streaks.total_evening_completions;

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="rounded-2xl border border-cream-dark bg-white shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-cream-dark bg-cream/40">
        <h2 className="text-lg font-semibold text-navy">Your Adhkar Journey</h2>
      </div>

      <div className="p-5 space-y-5">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-navy-light">🌅 Morning streak</p>
            <p className="font-semibold text-navy">🔥 {streaks.morning_current_streak} days</p>
          </div>
          <div>
            <p className="text-navy-light">🌙 Evening streak</p>
            <p className="font-semibold text-navy">🔥 {streaks.evening_current_streak} days</p>
          </div>
          <div>
            <p className="text-navy-light">🏆 Best morning</p>
            <p className="font-semibold text-navy">{streaks.morning_best_streak} days</p>
          </div>
          <div>
            <p className="text-navy-light">🏆 Best evening</p>
            <p className="font-semibold text-navy">{streaks.evening_best_streak} days</p>
          </div>
          <div>
            <p className="text-navy-light">✅ Total completions</p>
            <p className="font-semibold text-navy">{totalCompletions}</p>
          </div>
          <div>
            <p className="text-navy-light">📅 Consistency</p>
            <p className="font-semibold text-navy">{consistencyPct}% this month</p>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-navy-light mb-3">
            {now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
          </p>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <span key={`${d}-${i}`} className="text-[10px] text-navy-light font-medium">
                {d}
              </span>
            ))}
            {Array.from({ length: new Date(year, month - 1, 1).getDay() }).map((_, i) => (
              <span key={`pad-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const row = historyByDate.get(date);
              const isFuture = day > todayDay;

              return (
                <div
                  key={day}
                  className={`rounded-lg py-1.5 text-[10px] ${
                    isFuture ? "opacity-30" : "bg-cream/60"
                  }`}
                >
                  <span className="block text-navy font-medium">{day}</span>
                  <span className="flex justify-center gap-0.5 mt-0.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        row?.morning_completed ? "bg-gold" : "bg-cream-dark"
                      }`}
                      title="Morning"
                    />
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        row?.evening_completed ? "bg-navy-light" : "bg-cream-dark"
                      }`}
                      title="Evening"
                    />
                  </span>
                </div>
              );
            })}
          </div>
          <div className="flex items-center gap-4 mt-3 text-[10px] text-navy-light">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-gold" /> Morning
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-navy-light" /> Evening
            </span>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
