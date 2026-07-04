"use client";

import { useState } from "react";
import { format, parseISO } from "date-fns";
import {
  PRAYER_META,
  statusDotColor,
  type PrayerName,
  type PrayerStatus,
} from "@/lib/namaz";
import type { DayPrayerSummary } from "@/lib/supabase/namazQueries";
import { cn } from "@/lib/utils";

type HistoryTabProps = {
  history: DayPrayerSummary[];
  currentStreak: number;
};

export default function HistoryTab({ history, currentStreak }: HistoryTabProps) {
  const [selected, setSelected] = useState<DayPrayerSummary | null>(null);

  const thisMonth = history.filter((d) => {
    const now = new Date();
    const day = parseISO(d.date);
    return day.getMonth() === now.getMonth() && day.getFullYear() === now.getFullYear();
  });

  const recorded = thisMonth.filter((d) => d.anyRecorded);
  const onTimeDays = thisMonth.filter((d) => d.allOnTime).length;
  const monthPercent =
    recorded.length > 0 ? Math.round((onTimeDays / recorded.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-cream-dark bg-white p-4 text-center">
          <p className="text-2xl font-bold text-navy">{monthPercent}%</p>
          <p className="text-xs text-navy-light">This month on time</p>
        </div>
        <div className="rounded-xl border border-cream-dark bg-white p-4 text-center">
          <p className="text-2xl font-bold text-navy">🔥 {currentStreak}</p>
          <p className="text-xs text-navy-light">Current all-prayer streak</p>
        </div>
      </div>

      <section className="rounded-xl border border-cream-dark bg-white p-4">
        <h3 className="font-semibold text-navy mb-3">Last 30 days</h3>
        <div className="flex flex-wrap gap-3">
          {history.map((day) => (
            <button
              key={day.date}
              type="button"
              onClick={() => setSelected(day)}
              className={cn(
                "flex flex-col items-center gap-1 p-1 rounded-lg hover:bg-cream/50",
                selected?.date === day.date && "bg-cream ring-1 ring-gold"
              )}
            >
              <div className="flex gap-0.5">
                {day.prayers.map((p) => (
                  <span
                    key={p.name}
                    className={cn("h-2 w-2 rounded-full", statusDotColor(p.status))}
                    title={`${p.name}: ${p.status}`}
                  />
                ))}
              </div>
              <span className="text-[10px] text-navy-light">
                {format(parseISO(day.date), "d")}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-3 mt-4 text-xs text-navy-light">
          <span>🟢 Prayed</span>
          <span>🟡 Qaza</span>
          <span>🔴 Missed</span>
          <span>⚪ Not recorded</span>
        </div>
      </section>

      {selected && (
        <section className="rounded-xl border border-cream-dark bg-white p-4">
          <h3 className="font-semibold text-navy">
            {format(parseISO(selected.date), "EEEE, MMMM d, yyyy")}
          </h3>
          <ul className="mt-3 space-y-2">
            {selected.prayers.map((p) => {
              const meta = PRAYER_META[p.name as PrayerName];
              return (
                <li
                  key={p.name}
                  className="flex items-center justify-between text-sm border-b border-cream-dark pb-2 last:border-0"
                >
                  <span>
                    {meta.emoji} {p.name}
                  </span>
                  <StatusLabel status={p.status} />
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}

function StatusLabel({ status }: { status: PrayerStatus }) {
  switch (status) {
    case "prayed":
      return <span className="text-emerald-600">✓ Prayed on time</span>;
    case "qaza":
      return <span className="text-amber-600">⏰ Qaza</span>;
    case "missed":
      return <span className="text-red-600">✗ Missed</span>;
    default:
      return <span className="text-navy-light">Not recorded</span>;
  }
}
