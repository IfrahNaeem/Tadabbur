"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import type { SurahMapCell } from "@/lib/progress";
import {
  formatSurahProgress,
  SURAH_MAP_COLORS,
} from "@/lib/progress";
import { cn } from "@/lib/utils";

interface QuranMapProps {
  cells: SurahMapCell[];
}

export default function QuranMap({ cells }: QuranMapProps) {
  const router = useRouter();
  const [hovered, setHovered] = useState<SurahMapCell | null>(null);
  const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });

  const summary = useMemo(() => {
    return cells.reduce(
      (acc, cell) => {
        acc[cell.status] += 1;
        return acc;
      },
      { none: 0, partial: 0, complete: 0, "complete-tadabbur": 0 }
    );
  }, [cells]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative rounded-2xl border border-navy/10 bg-navy-dark p-4 sm:p-6 shadow-2xl overflow-hidden"
    >
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(201,168,76,0.12),transparent_55%)] pointer-events-none" />

      <div className="relative space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-cream">Your Quran map</h2>
            <p className="text-sm text-cream/60 mt-1">
              Every block is a Surah — sized by length, colored by your journey
            </p>
          </div>
          <div className="flex flex-wrap gap-3 text-xs text-cream/70">
            <LegendItem color={SURAH_MAP_COLORS.none} label="Not started" />
            <LegendItem color={SURAH_MAP_COLORS.partial} label="In progress" />
            <LegendItem color={SURAH_MAP_COLORS.complete} label="Fully read" />
            <LegendItem color={SURAH_MAP_COLORS["complete-tadabbur"]} label="Read + tadabbur" />
          </div>
        </div>

        <div
          className="relative w-full rounded-xl overflow-hidden border border-white/5"
          style={{ aspectRatio: "16 / 10", minHeight: 320 }}
          onMouseLeave={() => setHovered(null)}
        >
          {cells.map((cell, index) => {
            const minDim = Math.min(cell.w, cell.h);
            const showLabel = minDim > 4.5;

            return (
              <motion.button
                key={cell.surahNum}
                type="button"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.25, delay: Math.min(index * 0.004, 0.4) }}
                className={cn(
                  "absolute border border-black/20 transition-transform hover:scale-[1.03] hover:z-10 focus:outline-none focus-visible:ring-2 focus-visible:ring-gold"
                )}
                style={{
                  left: `${cell.x}%`,
                  top: `${cell.y}%`,
                  width: `${cell.w}%`,
                  height: `${cell.h}%`,
                  backgroundColor: SURAH_MAP_COLORS[cell.status],
                }}
                onMouseEnter={(event) => {
                  setHovered(cell);
                  setTooltipPos({ x: event.clientX, y: event.clientY });
                }}
                onMouseMove={(event) => {
                  setTooltipPos({ x: event.clientX, y: event.clientY });
                }}
                onClick={() => router.push(`/surah/${cell.surahNum}`)}
                aria-label={`${cell.englishName}, ${formatSurahProgress(cell)}`}
              >
                {showLabel && (
                  <span className="absolute inset-0 flex items-center justify-center text-[10px] sm:text-xs font-semibold text-white/80 px-0.5">
                    {cell.surahNum}
                  </span>
                )}
              </motion.button>
            );
          })}

          {hovered && (
            <div
              className="pointer-events-none fixed z-50 rounded-lg bg-navy px-3 py-2 text-xs text-cream shadow-xl border border-gold/30 max-w-[220px]"
              style={{
                left: tooltipPos.x + 14,
                top: tooltipPos.y + 14,
              }}
            >
              <p className="font-semibold text-gold">{hovered.englishName}</p>
              <p className="font-arabic text-sm mt-0.5" dir="rtl">
                {hovered.arabicName}
              </p>
              <p className="text-cream/70 mt-1">{formatSurahProgress(hovered)}</p>
              {hovered.tadabburCount > 0 && (
                <p className="text-cream/60 mt-0.5">
                  {hovered.tadabburCount} tadabbur note{hovered.tadabburCount === 1 ? "" : "s"}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <MiniStat label="Not started" value={summary.none} />
          <MiniStat label="In progress" value={summary.partial} />
          <MiniStat label="Fully read" value={summary.complete} />
          <MiniStat label="Gold standard" value={summary["complete-tadabbur"]} />
        </div>
      </div>
    </motion.section>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: color }} />
      {label}
    </span>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-white/5 px-3 py-2">
      <p className="text-lg font-bold text-cream">{value}</p>
      <p className="text-xs text-cream/55">{label}</p>
    </div>
  );
}
