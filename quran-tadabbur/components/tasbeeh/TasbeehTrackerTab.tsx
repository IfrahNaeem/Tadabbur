"use client";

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
import type { DailyLogSummary } from "@/lib/supabase/tasbeehQueries";
import type { Tasbeeh } from "@/types";
import { cn } from "@/lib/utils";
import { todayDateString } from "@/lib/tasbeeh";

type TasbeehTrackerTabProps = {
  dailyTasbeeh: Tasbeeh[];
  weeklyLogs: { date: string; total: number }[];
  history: DailyLogSummary[];
  streak: { current: number; best: number };
};

function statusIcon(item: Tasbeeh) {
  if (item.completed) return "✅";
  if (item.current_count > 0) return "🔄";
  return "⏳";
}

function statusPrefix(item: Tasbeeh) {
  if (item.completed) return "✓";
  if (item.current_count > 0) return "○";
  return "○";
}

export default function TasbeehTrackerTab({
  dailyTasbeeh,
  weeklyLogs,
  history,
  streak,
}: TasbeehTrackerTabProps) {
  const today = todayDateString();
  const chartData = weeklyLogs.map((d) => ({
    day: format(parseISO(d.date), "EEE"),
    total: d.total,
    date: d.date,
  }));

  const calendarDays = history.slice(-30);

  return (
    <div className="space-y-8">
      {/* Today */}
      <section className="rounded-2xl border border-cream-dark bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-cream-dark bg-cream/50">
          <h2 className="font-semibold text-navy">
            Today — {format(parseISO(today), "MMMM d, yyyy")}
          </h2>
        </div>
        <ul className="divide-y divide-cream-dark">
          {dailyTasbeeh.map((item) => {
            const pct = item.target_count
              ? Math.min(100, (item.current_count / item.target_count) * 100)
              : 0;
            return (
              <li key={item.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-sm text-navy">
                    {statusPrefix(item)} {item.name}
                  </span>
                  <span className="text-sm text-navy-light shrink-0">
                    {item.current_count}/{item.target_count} {statusIcon(item)}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-cream-dark overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all",
                      item.completed ? "bg-emerald-500" : "bg-gold"
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </li>
            );
          })}
          {dailyTasbeeh.length === 0 && (
            <li className="px-4 py-6 text-center text-sm text-navy-light">
              No daily tasbeeh yet. Count on the Counter tab to begin.
            </li>
          )}
        </ul>
      </section>

      {/* Weekly chart */}
      <section className="rounded-2xl border border-cream-dark bg-white p-4">
        <h2 className="font-semibold text-navy mb-4">Last 7 days</h2>
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E8E0D4" />
              <XAxis dataKey="day" tick={{ fill: "#1B2A4A", fontSize: 12 }} />
              <YAxis tick={{ fill: "#1B2A4A", fontSize: 12 }} allowDecimals={false} />
              <Tooltip
                contentStyle={{
                  background: "#F5F0E8",
                  border: "1px solid #E8E0D4",
                  borderRadius: 8,
                }}
                formatter={(value) => [`${value ?? 0} counts`, "Total"]}
                labelFormatter={(_, payload) => {
                  const row = payload?.[0]?.payload as { date?: string } | undefined;
                  return row?.date ? format(parseISO(row.date), "MMM d") : "";
                }}
              />
              <Bar dataKey="total" fill="#C9A84C" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Streak */}
      <section className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-cream-dark bg-white p-4 text-center">
          <p className="text-2xl font-bold text-navy">🔥 {streak.current}</p>
          <p className="text-xs text-navy-light mt-1">Current streak (days)</p>
        </div>
        <div className="rounded-xl border border-cream-dark bg-white p-4 text-center">
          <p className="text-2xl font-bold text-navy">🏆 {streak.best}</p>
          <p className="text-xs text-navy-light mt-1">Best streak</p>
        </div>
      </section>

      {/* Calendar history */}
      <section className="rounded-2xl border border-cream-dark bg-white p-4">
        <h2 className="font-semibold text-navy mb-3">History (30 days)</h2>
        <div className="flex flex-wrap gap-2">
          {calendarDays.map((day) => (
            <div
              key={day.date}
              title={`${day.date}: ${day.total} counts`}
              className="flex flex-col items-center gap-1"
            >
              <span
                className={cn(
                  "h-3 w-3 rounded-full",
                  day.completedAll
                    ? "bg-emerald-500"
                    : day.partial
                      ? "bg-gold"
                      : "bg-gray-300"
                )}
              />
              <span className="text-[10px] text-navy-light">
                {format(parseISO(day.date), "d")}
              </span>
            </div>
          ))}
        </div>
        <div className="flex gap-4 mt-4 text-xs text-navy-light">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> All complete
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-gold" /> Partial
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-gray-300" /> Missed
          </span>
        </div>
      </section>
    </div>
  );
}
