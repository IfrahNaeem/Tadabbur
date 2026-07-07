"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export type DailyAdhkarWidgetProps = {
  morning: { completed: number; total: number; done: boolean };
  evening: { completed: number; total: number; done: boolean };
  morningStreak: number;
  eveningStreak: number;
};

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 rounded-full bg-cream-dark overflow-hidden">
      <div
        className="h-full rounded-full bg-gold transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export default function DailyAdhkarWidget({
  morning,
  evening,
  morningStreak,
  eveningStreak,
}: DailyAdhkarWidgetProps) {
  const morningPending = !morning.done && morning.completed === 0;
  const ctaLabel = morningPending
    ? "Start Morning Adhkar →"
    : !evening.done
      ? "Continue Evening Adhkar →"
      : "View Adhkar →";

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut", delay: 0.08 }}
      className="rounded-2xl border border-cream-dark bg-white shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-cream-dark bg-cream/40 flex items-baseline justify-between gap-2">
        <Link href="/adhkar" className="group">
          <h2 className="text-lg font-semibold text-navy group-hover:text-gold-dark transition-colors">
            <span className="font-arabic text-gold-dark" dir="rtl">
              الأذكار
            </span>{" "}
            Daily Adhkar
          </h2>
        </Link>
      </div>

      <div className="p-5 space-y-4">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-navy">
              🌅 Morning{" "}
              <span className="text-navy-light font-normal">
                {morning.completed}/{morning.total}
              </span>
            </span>
            <span className="text-xs text-gold-dark">🔥{morningStreak}</span>
          </div>
          <ProgressBar value={morning.completed} max={morning.total} />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-navy">
              🌙 Evening{" "}
              <span className="text-navy-light font-normal">
                {evening.completed}/{evening.total}
              </span>
            </span>
            <span className="text-xs text-navy-light">
              {evening.done ? "done" : evening.completed > 0 ? "in progress" : "pending"}
            </span>
          </div>
          <ProgressBar value={evening.completed} max={evening.total} />
        </div>

        <Link
          href="/adhkar"
          className="inline-flex w-full items-center justify-center rounded-xl bg-gold/15 border border-gold/30 px-4 py-2.5 text-sm font-semibold text-gold-dark hover:bg-gold/25 hover:text-gold transition-colors"
        >
          {ctaLabel}
        </Link>
      </div>
    </motion.section>
  );
}
