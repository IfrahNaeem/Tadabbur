"use client";

import { useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  buildSurahReadingStats,
  computeJuzzProgress,
  computeKhatmCount,
  loadWeeklyGoal,
  READING_MAP_COLORS,
  saveWeeklyGoal,
  type ReadingSurahMapStatus,
} from "@/lib/reading";
import { getWeekAyahTotal } from "@/lib/supabase/readingQueries";
import type { PhysicalReadingLog, QuranReadingProgress, Surah } from "@/types";
import { cn } from "@/lib/utils";

type ProgressTabProps = {
  progress: QuranReadingProgress;
  allLogs: PhysicalReadingLog[];
  surahs: Surah[];
  monthLogs: PhysicalReadingLog[];
};

const STATUS_LABELS: Record<ReadingSurahMapStatus, string> = {
  none: "Not started",
  partial: "Partially read",
  complete: "Fully read once",
  multiple: "Read multiple times",
};

export default function ProgressTab({
  progress,
  allLogs,
  surahs,
  monthLogs,
}: ProgressTabProps) {
  const [weeklyGoal, setWeeklyGoalState] = useState(loadWeeklyGoal);
  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  const [goalInput, setGoalInput] = useState(String(weeklyGoal));

  const statsMap = useMemo(() => buildSurahReadingStats(allLogs, surahs), [allLogs, surahs]);
  const juzzProgress = useMemo(() => computeJuzzProgress(allLogs), [allLogs]);
  const khatmCount = computeKhatmCount(progress.total_ayahs_read);
  const weekTotal = getWeekAyahTotal(allLogs);

  const chartData = useMemo(() => {
    const byDate = new Map<string, number>();
    for (const log of monthLogs) {
      byDate.set(log.read_date, (byDate.get(log.read_date) ?? 0) + log.total_ayahs_read);
    }
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, ayahs]) => ({
        day: format(parseISO(date), "d"),
        ayahs,
        date,
      }));
  }, [monthLogs]);

  const selectedInfo = selectedSurah ? statsMap.get(selectedSurah) : null;
  const selectedMeta = selectedSurah ? surahs.find((s) => s.number === selectedSurah) : null;

  const saveGoal = () => {
    const n = Number.parseInt(goalInput, 10);
    if (!Number.isNaN(n) && n > 0) {
      setWeeklyGoalState(n);
      saveWeeklyGoal(n);
    }
  };

  const goalPct = weeklyGoal > 0 ? Math.min(100, Math.round((weekTotal / weeklyGoal) * 100)) : 0;
  const goalRemaining = Math.max(0, weeklyGoal - weekTotal);

  return (
    <div className="space-y-8">
      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total Ayahs", value: progress.total_ayahs_read.toLocaleString(), icon: "📖" },
          { label: "Day Streak", value: String(progress.reading_streak), icon: "🔥" },
          { label: "Surahs Done", value: String(progress.total_surahs_completed), icon: "✅" },
          { label: "Khatm Count", value: String(khatmCount), icon: "🕌" },
        ].map(({ label, value, icon }) => (
          <div
            key={label}
            className="rounded-xl border border-cream-dark bg-white p-4 text-center"
          >
            <p className="text-2xl font-bold text-navy">{value}</p>
            <p className="text-xs text-navy-light mt-1">
              {icon} {label}
            </p>
          </div>
        ))}
      </div>

      {/* Surah grid */}
      <section className="rounded-2xl border border-cream-dark bg-white p-4 sm:p-5">
        <h3 className="font-semibold text-navy mb-2">Quran Completion Map</h3>
        <p className="text-xs text-navy-light mb-4">
          ⬜ Not started · 🟨 Partial · 🟩 Complete · 🟦 Multiple times
        </p>
        <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-10 gap-1">
          {surahs.map((surah) => {
            const stat = statsMap.get(surah.number);
            const status = stat?.status ?? "none";
            return (
              <button
                key={surah.number}
                type="button"
                title={`${surah.englishName} — ${STATUS_LABELS[status]}`}
                onClick={() => setSelectedSurah(surah.number)}
                className={cn(
                  "aspect-square rounded text-[10px] font-bold text-navy/70 hover:ring-2 hover:ring-gold/50 transition-shadow",
                  selectedSurah === surah.number && "ring-2 ring-gold"
                )}
                style={{ backgroundColor: READING_MAP_COLORS[status] }}
              >
                {surah.number}
              </button>
            );
          })}
        </div>
        {selectedInfo && selectedMeta && (
          <div className="mt-4 rounded-xl bg-cream/60 p-4 text-sm text-navy">
            <p className="font-semibold">{selectedMeta.englishName}</p>
            <p>
              Read {selectedInfo.fullReadCount} time{selectedInfo.fullReadCount !== 1 ? "s" : ""} ·{" "}
              {selectedInfo.uniqueAyahsRead}/{selectedMeta.numberOfAyahs} unique ayahs
            </p>
            {selectedInfo.lastReadDate && (
              <p className="text-navy-light">
                Last read: {format(parseISO(selectedInfo.lastReadDate), "MMMM d, yyyy")}
              </p>
            )}
          </div>
        )}
      </section>

      {/* Monthly chart */}
      <section className="rounded-2xl border border-cream-dark bg-navy p-4 sm:p-5">
        <h3 className="font-semibold text-cream mb-4">Ayahs Read This Month</h3>
        {chartData.length === 0 ? (
          <p className="text-cream/60 text-sm text-center py-8">No reading data this month yet.</p>
        ) : (
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff15" />
                <XAxis dataKey="day" tick={{ fill: "#F5F0E8", fontSize: 11 }} />
                <YAxis tick={{ fill: "#F5F0E8", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    background: "#1B2A4A",
                    border: "1px solid #C9A84C",
                    borderRadius: 8,
                    color: "#F5F0E8",
                  }}
                  formatter={(value) => [`${value} ayahs`, "Read"]}
                  labelFormatter={(_, payload) => {
                    const item = payload?.[0]?.payload as { date?: string } | undefined;
                    return item?.date ? format(parseISO(item.date), "MMM d") : "";
                  }}
                />
                <Bar dataKey="ayahs" fill="#C9A84C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Weekly goal */}
      <section className="rounded-2xl border border-cream-dark bg-white p-5">
        <h3 className="font-semibold text-navy mb-3">Weekly Goal</h3>
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span className="text-sm text-navy">My goal:</span>
          <input
            type="number"
            min={1}
            value={goalInput}
            onChange={(e) => setGoalInput(e.target.value)}
            className="w-24 rounded-lg border border-cream-dark px-3 py-1.5 text-sm text-navy"
          />
          <span className="text-sm text-navy">ayahs per week</span>
          <button
            type="button"
            onClick={saveGoal}
            className="text-sm text-gold-dark hover:underline"
          >
            Save
          </button>
        </div>
        <div className="h-3 rounded-full bg-cream-dark overflow-hidden mb-2">
          <div
            className="h-full rounded-full bg-gold transition-all"
            style={{ width: `${goalPct}%` }}
          />
        </div>
        <p className="text-sm text-navy">
          You have read {weekTotal} of {weeklyGoal} ayahs this week
        </p>
        {goalRemaining > 0 ? (
          <p className="text-sm text-gold-dark mt-1">{goalRemaining} more to reach your goal 💪</p>
        ) : (
          <p className="text-sm text-emerald-600 mt-1">Goal reached — MashaAllah! 🎉</p>
        )}
      </section>

      {/* Juzz progress */}
      <section className="rounded-2xl border border-cream-dark bg-white p-5">
        <h3 className="font-semibold text-navy mb-4">Juzz Progress</h3>
        <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
          {juzzProgress.map(({ juz, pct }) => (
            <li key={juz} className="flex items-center gap-3 text-xs">
              <span className="w-14 shrink-0 text-navy-light">Juzz {juz}</span>
              <div className="flex-1 h-2 rounded-full bg-cream-dark overflow-hidden">
                <div
                  className="h-full rounded-full bg-navy transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-10 text-right text-navy-light">{pct}%</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
