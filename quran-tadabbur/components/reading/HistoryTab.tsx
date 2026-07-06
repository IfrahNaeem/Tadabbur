"use client";

import { useMemo, useState } from "react";
import { format, parseISO, startOfMonth, endOfMonth, eachDayOfInterval, isSameMonth } from "date-fns";
import { Trash2 } from "lucide-react";
import {
  formatReadingDate,
  getTrackedSurahMeta,
  readingTypeIcon,
  todayDateString,
  TRACKED_SURAHS,
} from "@/lib/reading";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import {
  deleteReadingLog,
  getReadingLogsForDate,
} from "@/lib/supabase/readingQueries";
import type { DailySurahTracker, PhysicalReadingLog } from "@/types";
import { cn } from "@/lib/utils";

type HistoryTabProps = {
  userId: string;
  recentLogs: PhysicalReadingLog[];
  monthLogs: PhysicalReadingLog[];
  monthTracker: DailySurahTracker[];
  onLogsChange: (logs: PhysicalReadingLog[]) => void;
  onRecentChange: (logs: PhysicalReadingLog[]) => void;
  onProgressRefresh: () => void;
};

export default function HistoryTab({
  userId,
  recentLogs,
  monthLogs,
  monthTracker,
  onLogsChange,
  onRecentChange,
  onProgressRefresh,
}: HistoryTabProps) {
  const today = new Date();
  const [viewMonth, setViewMonth] = useState(today);
  const [selectedDate, setSelectedDate] = useState(todayDateString());
  const [dayDetail, setDayDetail] = useState<{
    logs: PhysicalReadingLog[];
    tracker: DailySurahTracker[];
  } | null>(null);
  const [loadingDay, setLoadingDay] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const monthStart = startOfMonth(viewMonth);
  const monthEnd = endOfMonth(viewMonth);
  const days = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const ayahsByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of monthLogs) {
      map.set(log.read_date, (map.get(log.read_date) ?? 0) + log.total_ayahs_read);
    }
    return map;
  }, [monthLogs]);

  const trackerByDate = useMemo(() => {
    const map = new Map<string, DailySurahTracker[]>();
    for (const t of monthTracker) {
      if (!t.is_completed) continue;
      const list = map.get(t.track_date) ?? [];
      list.push(t);
      map.set(t.track_date, list);
    }
    return map;
  }, [monthTracker]);

  const dailySurahCount = TRACKED_SURAHS.filter((s) => s.frequency !== "friday").length;

  const loadDayDetail = async (dateKey: string) => {
    setSelectedDate(dateKey);
    setLoadingDay(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const logs = await getReadingLogsForDate(supabase, userId, dateKey);
      const tracker = trackerByDate.get(dateKey) ?? [];
      setDayDetail({ logs, tracker });
    } finally {
      setLoadingDay(false);
    }
  };

  const handleDelete = async (logId: string) => {
    setDeletingId(logId);
    try {
      const supabase = createBrowserSupabaseClient();
      await deleteReadingLog(supabase, userId, logId);
      onRecentChange(recentLogs.filter((l) => l.id !== logId));
      onLogsChange(monthLogs.filter((l) => l.id !== logId));
      if (dayDetail) {
        setDayDetail({
          ...dayDetail,
          logs: dayDetail.logs.filter((l) => l.id !== logId),
        });
      }
      onProgressRefresh();
    } finally {
      setDeletingId(null);
    }
  };

  const firstDayOffset = monthStart.getDay();

  return (
    <div className="space-y-8">
      {/* Calendar */}
      <section className="rounded-2xl border border-cream-dark bg-white p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() =>
              setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1))
            }
            className="text-sm text-gold-dark hover:underline"
          >
            ← Prev
          </button>
          <h3 className="font-semibold text-navy">{format(viewMonth, "MMMM yyyy")}</h3>
          <button
            type="button"
            onClick={() =>
              setViewMonth(new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1))
            }
            className="text-sm text-gold-dark hover:underline"
          >
            Next →
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs text-navy-light mb-2">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayOffset }).map((_, i) => (
            <div key={`empty-${i}`} />
          ))}
          {days.map((day) => {
            const key = format(day, "yyyy-MM-dd");
            const ayahs = ayahsByDate.get(key) ?? 0;
            const completed = trackerByDate.get(key) ?? [];
            const dailyDone = completed.filter((t) => {
              const meta = getTrackedSurahMeta(t.surah_num);
              return meta?.frequency === "daily";
            }).length;
            const kahfDone = completed.some((t) => t.surah_num === 18);
            const isFriday = day.getDay() === 5;
            const isSelected = selectedDate === key;

            return (
              <button
                key={key}
                type="button"
                onClick={() => void loadDayDetail(key)}
                className={cn(
                  "relative min-h-[52px] rounded-lg border p-1 text-left transition-colors hover:border-gold/50",
                  isSelected ? "border-gold bg-gold/10" : "border-cream-dark",
                  !isSameMonth(day, viewMonth) && "opacity-40"
                )}
              >
                <span className="text-xs font-medium text-navy">{format(day, "d")}</span>
                {ayahs > 0 && (
                  <span className="block text-[10px] font-bold text-gold-dark">{ayahs}</span>
                )}
                {dailyDone >= dailySurahCount && dailySurahCount > 0 && (
                  <span className="absolute bottom-1 right-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
                )}
                {isFriday && kahfDone && (
                  <span className="absolute top-1 right-1 text-[8px]">⭐</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Day detail */}
        <div className="mt-4 rounded-xl bg-cream/50 p-4 min-h-[100px]">
          {loadingDay ? (
            <p className="text-sm text-navy-light text-center">Loading…</p>
          ) : dayDetail ? (
            <div className="text-sm space-y-2">
              <p className="font-semibold text-navy">{formatReadingDate(selectedDate)}</p>
              {dayDetail.logs.length === 0 && dayDetail.tracker.length === 0 ? (
                <p className="text-navy-light">No activity on this day.</p>
              ) : (
                <>
                  <ul className="space-y-1">
                    {dayDetail.logs.map((log) => (
                      <li key={log.id} className="text-navy">
                        · {log.surah_name} {log.surah_num}:{log.from_ayah}-{log.to_ayah} (
                        {log.total_ayahs_read} ayahs)
                      </li>
                    ))}
                    {dayDetail.tracker.map((t) => (
                      <li key={t.id} className="text-emerald-700">
                        · {t.surah_name} ✅
                      </li>
                    ))}
                  </ul>
                  <p className="font-medium text-navy pt-1">
                    Total:{" "}
                    {dayDetail.logs.reduce((s, l) => s + l.total_ayahs_read, 0)} ayahs
                  </p>
                </>
              )}
            </div>
          ) : (
            <p className="text-sm text-navy-light text-center">Click a date to see details</p>
          )}
        </div>
      </section>

      {/* Recent entries */}
      <section className="rounded-2xl border border-cream-dark bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-cream-dark bg-cream/50">
          <h3 className="font-semibold text-navy">Recent Entries</h3>
        </div>
        {recentLogs.length === 0 ? (
          <p className="px-4 py-6 text-sm text-navy-light text-center">No entries yet.</p>
        ) : (
          <ul className="divide-y divide-cream-dark">
            {recentLogs.map((log) => (
              <li
                key={log.id}
                className="px-4 py-3 flex items-center gap-3 text-sm"
              >
                <div className="flex-1 min-w-0">
                  <p className="text-navy font-medium truncate">
                    {readingTypeIcon(log.reading_type)} {log.surah_name}
                  </p>
                  <p className="text-xs text-navy-light">
                    {format(parseISO(log.read_date), "MMM d, yyyy")} · {log.from_ayah}-{log.to_ayah} ·{" "}
                    {log.total_ayahs_read} ayahs · {log.reading_type}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(log.id)}
                  disabled={deletingId === log.id}
                  className="p-2 text-red-500 hover:bg-red-50 rounded-lg disabled:opacity-40"
                  aria-label="Delete entry"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
