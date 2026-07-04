"use client";

import {
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
} from "recharts";
import { PRAYER_NAMES } from "@/lib/namaz";
import { dailyHadith } from "@/lib/namaz";
import type { NamazStats } from "@/lib/supabase/namazQueries";

type StatsTabProps = {
  stats: NamazStats;
};

export default function StatsTab({ stats }: StatsTabProps) {
  const hadith = dailyHadith();

  const radarData = PRAYER_NAMES.map((name) => ({
    prayer: name,
    rate: stats.weeklyByPrayer[name],
  }));

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-cream-dark bg-white p-4">
        <h3 className="font-semibold text-navy mb-4">This week</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={radarData}>
              <PolarGrid stroke="#E8E0D4" />
              <PolarAngleAxis dataKey="prayer" tick={{ fill: "#1B2A4A", fontSize: 11 }} />
              <Radar
                name="On-time %"
                dataKey="rate"
                stroke="#C9A84C"
                fill="#C9A84C"
                fillOpacity={0.35}
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="rounded-xl border border-cream-dark bg-white p-4">
        <h3 className="font-semibold text-navy mb-4">All time</h3>
        <dl className="grid grid-cols-2 gap-4 text-sm">
          <StatItem label="Total prayers prayed" value={stats.totalPrayed.toLocaleString()} />
          <StatItem label="Prayers on time" value={`${stats.onTimePercent}%`} />
          <StatItem label="Best streak" value={`${stats.bestStreak} days`} />
          <StatItem label="Current streak" value={`${stats.currentStreak} days`} />
          <StatItem label="Qaza made up" value={String(stats.qazaMadeUp)} />
          <StatItem label="Qaza remaining" value={String(stats.qazaRemaining)} />
        </dl>
      </section>

      <blockquote className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm italic text-navy-light">
        <p>&ldquo;{hadith.text}&rdquo;</p>
        <footer className="mt-2 text-xs not-italic text-navy">— {hadith.source}</footer>
      </blockquote>
    </div>
  );
}

function StatItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-navy-light text-xs">{label}</dt>
      <dd className="font-bold text-navy text-lg">{value}</dd>
    </div>
  );
}
