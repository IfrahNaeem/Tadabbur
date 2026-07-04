"use client";

import { motion } from "framer-motion";
import { Flame } from "lucide-react";
import type { CalendarDay } from "@/lib/progress";
import { cn } from "@/lib/utils";
import Card from "@/components/ui/Card";

interface StreakCalendarProps {
  days: CalendarDay[];
  currentStreak: number;
  longestStreak: number;
}

const LEVEL_CLASS: Record<0 | 1 | 2, string> = {
  0: "bg-cream-dark",
  1: "bg-gold/35",
  2: "bg-gold",
};

export default function StreakCalendar({
  days,
  currentStreak,
  longestStreak,
}: StreakCalendarProps) {
  const weeks: CalendarDay[][] = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push(days.slice(i, i + 7));
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.15 }}
    >
      <Card variant="elevated" className="space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-navy">Activity calendar</h2>
            <p className="text-sm text-navy-light mt-1">Last 90 days of reading & reflection</p>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <div className="text-right">
              <p className="font-bold text-navy flex items-center gap-1 justify-end">
                <Flame className="h-4 w-4 text-orange-500" />
                {currentStreak}
              </p>
              <p className="text-xs text-navy-light">Current streak</p>
            </div>
            <div className="text-right">
              <p className="font-bold text-navy">{longestStreak}</p>
              <p className="text-xs text-navy-light">Longest streak</p>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="inline-flex gap-1 min-w-max">
            {weeks.map((week, weekIndex) => (
              <div key={weekIndex} className="flex flex-col gap-1">
                {week.map((day) => (
                  <div
                    key={day.date}
                    title={`${day.date}${day.level === 2 ? " — wrote tadabbur" : day.level === 1 ? " — read verses" : ""}`}
                    className={cn(
                      "h-3 w-3 rounded-sm transition-colors",
                      LEVEL_CLASS[day.level]
                    )}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-navy-light">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-cream-dark" />
            No activity
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-gold/35" />
            Read verses
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-sm bg-gold" />
            Wrote tadabbur
          </span>
        </div>
      </Card>
    </motion.section>
  );
}
