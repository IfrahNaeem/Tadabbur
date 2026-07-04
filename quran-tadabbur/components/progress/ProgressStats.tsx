"use client";

import { motion } from "framer-motion";
import { BookOpen, Flame, PenLine, Trophy } from "lucide-react";
import Card from "@/components/ui/Card";
import { TOTAL_QURAN_VERSES } from "@/lib/progress";

interface ProgressStatsProps {
  versesRead: number;
  tadabburCount: number;
  currentStreak: number;
  longestStreak: number;
  surahsCompleted: number;
}

const statCards = [
  {
    key: "verses",
    icon: BookOpen,
    label: "Verses read",
    accent: "text-gold",
  },
  {
    key: "tadabbur",
    icon: PenLine,
    label: "Tadabbur written",
    accent: "text-navy",
  },
  {
    key: "streak",
    icon: Flame,
    label: "Streak",
    accent: "text-orange-500",
  },
  {
    key: "surahs",
    icon: Trophy,
    label: "Surahs completed",
    accent: "text-gold-dark",
  },
] as const;

export default function ProgressStats({
  versesRead,
  tadabburCount,
  currentStreak,
  longestStreak,
  surahsCompleted,
}: ProgressStatsProps) {
  const values: Record<(typeof statCards)[number]["key"], string> = {
    verses: `${versesRead.toLocaleString()} / ${TOTAL_QURAN_VERSES.toLocaleString()}`,
    tadabbur: tadabburCount.toLocaleString(),
    streak: `${currentStreak} day${currentStreak === 1 ? "" : "s"}`,
    surahs: surahsCompleted.toLocaleString(),
  };

  const sublabels: Partial<Record<(typeof statCards)[number]["key"], string>> = {
    streak: `Longest: ${longestStreak} day${longestStreak === 1 ? "" : "s"}`,
  };

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {statCards.map(({ key, icon: Icon, label, accent }, index) => (
        <motion.div
          key={key}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: index * 0.06 }}
        >
          <Card variant="elevated" className="h-full space-y-2">
            <Icon className={`h-6 w-6 ${accent}`} />
            <p className="text-2xl font-bold text-navy leading-tight">{values[key]}</p>
            <p className="text-sm text-navy-light">{label}</p>
            {sublabels[key] && (
              <p className="text-xs text-navy-light/80">{sublabels[key]}</p>
            )}
          </Card>
        </motion.div>
      ))}
    </div>
  );
}
