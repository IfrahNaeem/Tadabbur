"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { LAST_READ_KEY } from "@/lib/dashboard";
import type { SurahCompletionLevel } from "@/lib/dashboard";

interface SurahMapProps {
  completion: SurahCompletionLevel[];
}

const LEVEL_STYLES: Record<SurahCompletionLevel, string> = {
  none: "bg-navy/15 hover:bg-navy/25",
  read: "bg-gold/40 hover:bg-gold/55",
  tadabbur: "bg-gold hover:bg-gold-light",
};

function SurahMap({ completion }: SurahMapProps) {
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-1.5">
        {completion.map((level, index) => {
          const surah = index + 1;
          return (
            <Link
              key={surah}
              href={`/surah/${surah}`}
              title={`Surah ${surah}`}
              className={cn(
                "h-3 w-3 rounded-full transition-colors",
                LEVEL_STYLES[level]
              )}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap gap-4 text-xs text-navy-light">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-navy/15" />
          Not read
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gold/40" />
          Read
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-gold" />
          Tadabbur written
        </span>
      </div>
    </div>
  );
}

interface ReadingPlanProgressProps {
  versesCompleted: number;
  planTarget: number;
  readingPlanLabel: string;
  serverLastRead: { surah: number; ayah: number } | null;
  surahCompletion: SurahCompletionLevel[];
}

export default function ReadingPlanProgress({
  versesCompleted,
  planTarget,
  readingPlanLabel,
  serverLastRead,
  surahCompletion,
}: ReadingPlanProgressProps) {
  const [lastRead, setLastRead] = useState(serverLastRead);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LAST_READ_KEY);
      if (stored) {
        const parsed = JSON.parse(stored) as { surah: number; ayah: number };
        if (parsed.surah && parsed.ayah) {
          setLastRead(parsed);
        }
      }
    } catch {
      /* ignore */
    }
  }, [serverLastRead]);

  const progressPct = planTarget > 0
    ? Math.min(100, Math.round((versesCompleted / planTarget) * 100))
    : 0;

  const continueHref = lastRead
    ? `/verse/${lastRead.surah}/${lastRead.ayah}`
    : "/surah/1";

  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.1, ease: "easeOut" }}
      className="rounded-2xl border border-cream-dark bg-white p-6 shadow-sm space-y-5"
    >
      <div>
        <h2 className="text-lg font-semibold text-navy mb-1">Reading plan</h2>
        <p className="text-sm text-navy-light">{readingPlanLabel}</p>
      </div>

      <div>
        <div className="flex items-baseline justify-between mb-2">
          <p className="text-sm font-medium text-navy">
            {versesCompleted.toLocaleString()} of {planTarget.toLocaleString()} verses
          </p>
          <span className="text-xs font-semibold text-gold-dark">{progressPct}%</span>
        </div>
        <div className="h-2.5 rounded-full bg-cream-dark overflow-hidden">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${progressPct}%` }}
            transition={{ duration: 0.8, ease: "easeOut", delay: 0.2 }}
            className="h-full rounded-full bg-gradient-to-r from-gold/70 to-gold"
          />
        </div>
      </div>

      <Link
        href={continueHref}
        className="inline-flex items-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-semibold text-cream hover:bg-navy-light transition-colors"
      >
        Continue reading
        <ChevronRight className="h-4 w-4" />
      </Link>

      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-navy-light mb-3">
          Surah map
        </p>
        <SurahMap completion={surahCompletion} />
      </div>
    </motion.section>
  );
}
