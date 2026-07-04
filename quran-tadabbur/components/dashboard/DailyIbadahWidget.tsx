"use client";

import Link from "next/link";
import { motion } from "framer-motion";

export type IbadahPrayerSummary = {
  prayed: number;
  total: number;
  pending: number;
  qazaToday: number;
};

export type IbadahTasbeehItem = {
  name: string;
  current: number;
  target: number;
  completed: boolean;
  inProgress: boolean;
};

export type DailyIbadahWidgetProps = {
  prayers: IbadahPrayerSummary;
  tasbeehTotal: { current: number; target: number };
  tasbeehItems: IbadahTasbeehItem[];
};

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div className="h-2 rounded-full bg-cream-dark overflow-hidden mt-1">
      <div
        className="h-full rounded-full bg-gold transition-all"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

function tasbeehIcon(item: IbadahTasbeehItem) {
  if (item.completed) return "✓";
  if (item.inProgress) return "🔄";
  return "⏳";
}

export default function DailyIbadahWidget({
  prayers,
  tasbeehTotal,
  tasbeehItems,
}: DailyIbadahWidgetProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut", delay: 0.05 }}
      className="rounded-2xl border border-cream-dark bg-white shadow-sm overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-cream-dark bg-cream/40">
        <h2 className="text-lg font-semibold text-navy">Today&apos;s Ibadah</h2>
      </div>

      <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-cream-dark">
        <div className="p-5 space-y-3">
          <p className="text-sm font-semibold text-navy">🕌 Prayers</p>
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-navy-light">
              {prayers.prayed}/{prayers.total}
            </span>
          </div>
          <ProgressBar value={prayers.prayed} max={prayers.total} />
          <ul className="text-xs text-navy-light space-y-0.5">
            <li>{prayers.pending} pending</li>
            <li>{prayers.qazaToday} qaza today</li>
          </ul>
          <Link
            href="/namaz"
            className="inline-block text-sm font-semibold text-gold-dark hover:text-gold"
          >
            Track →
          </Link>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-sm font-semibold text-navy">📿 Tasbeeh</p>
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-navy-light">
              {tasbeehTotal.current}/{tasbeehTotal.target}
            </span>
          </div>
          <ProgressBar value={tasbeehTotal.current} max={tasbeehTotal.target} />
          <ul className="text-xs text-navy space-y-0.5">
            {tasbeehItems.map((item) => (
              <li key={item.name}>
                {item.name}: {tasbeehIcon(item)}
              </li>
            ))}
          </ul>
          <Link
            href="/tasbeeh"
            className="inline-block text-sm font-semibold text-gold-dark hover:text-gold"
          >
            Count →
          </Link>
        </div>
      </div>
    </motion.section>
  );
}
