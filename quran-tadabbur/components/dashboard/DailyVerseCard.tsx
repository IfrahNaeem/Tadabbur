"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { BookOpen, CheckCircle2 } from "lucide-react";

interface DailyVerseCardProps {
  surah: number;
  ayah: number;
  surahName: string;
  arabicText: string;
  translation: string;
  reflectedToday: boolean;
}

export default function DailyVerseCard({
  surah,
  ayah,
  surahName,
  arabicText,
  translation,
  reflectedToday,
}: DailyVerseCardProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="relative overflow-hidden rounded-2xl bg-navy p-6 sm:p-8 shadow-xl"
    >
      <div className="absolute top-0 right-0 w-48 h-48 bg-gold/5 rounded-full -translate-y-1/2 translate-x-1/4" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-gold/5 rounded-full translate-y-1/2 -translate-x-1/4" />

      <div className="relative space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-gold mb-1">
              Today&apos;s Verse
            </p>
            <p className="text-sm text-cream/70">
              {surahName} · {surah}:{ayah}
            </p>
          </div>
          {reflectedToday && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-500/20 px-3 py-1 text-xs font-medium text-green-300 shrink-0">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Reflected today
            </span>
          )}
        </div>

        <p
          className="font-arabic text-2xl sm:text-3xl text-cream text-right leading-[2]"
          dir="rtl"
          lang="ar"
        >
          {arabicText}
        </p>

        <p className="text-sm sm:text-base text-cream/85 leading-relaxed border-l-2 border-gold/40 pl-4">
          {translation}
        </p>

        <Link
          href={`/verse/${surah}/${ayah}`}
          className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-semibold text-navy-dark hover:bg-gold-light transition-colors"
        >
          <BookOpen className="h-4 w-4" />
          Read and reflect
        </Link>
      </div>
    </motion.section>
  );
}
