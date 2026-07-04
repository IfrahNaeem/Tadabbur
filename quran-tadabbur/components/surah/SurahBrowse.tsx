"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { Search } from "lucide-react";
import type { Surah } from "@/types";
import Badge from "@/components/ui/Badge";
import { cn, toArabicNumeral } from "@/lib/utils";
import {
  ALPHABET,
  buildAlphabetIndex,
  getJuzFirstSurah,
} from "@/lib/juz";

type FilterTab = "all" | "meccan" | "medinan" | "in-progress" | "completed";

type SurahStatus = "none" | "progress" | "completed";

const FILTERS: { id: FilterTab; label: string }[] = [
  { id: "all", label: "All" },
  { id: "meccan", label: "Meccan" },
  { id: "medinan", label: "Medinan" },
  { id: "in-progress", label: "In Progress" },
  { id: "completed", label: "Completed" },
];

function getSurahStatus(readCount: number, totalAyahs: number): SurahStatus {
  if (readCount <= 0) return "none";
  if (readCount >= totalAyahs) return "completed";
  return "progress";
}

const STATUS_DOT: Record<SurahStatus, string> = {
  none: "bg-navy/20",
  progress: "bg-gold",
  completed: "bg-navy",
};

function matchesSearch(surah: Surah, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  if (String(surah.number) === q) return true;
  if (surah.englishName.toLowerCase().includes(q)) return true;
  if (surah.englishNameTranslation.toLowerCase().includes(q)) return true;
  if (surah.name.includes(query.trim())) return true;
  return false;
}

function passesFilter(
  surah: Surah,
  filter: FilterTab,
  readCount: number
): boolean {
  const status = getSurahStatus(readCount, surah.numberOfAyahs);

  switch (filter) {
    case "meccan":
      return surah.revelationType === "Meccan";
    case "medinan":
      return surah.revelationType === "Medinan";
    case "in-progress":
      return status === "progress";
    case "completed":
      return status === "completed";
    default:
      return true;
  }
}

function scrollToSurah(surahNum: number) {
  const el = document.getElementById(`surah-card-${surahNum}`);
  el?.scrollIntoView({ behavior: "smooth", block: "center" });
}

interface SurahCardProps {
  surah: Surah;
  readCount: number;
  index: number;
}

function SurahCard({ surah, readCount, index }: SurahCardProps) {
  const status = getSurahStatus(readCount, surah.numberOfAyahs);
  const progressPct =
    surah.numberOfAyahs > 0
      ? Math.min(100, Math.round((readCount / surah.numberOfAyahs) * 100))
      : 0;

  return (
    <motion.div
      id={`surah-card-${surah.number}`}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index * 0.02, 0.4) }}
    >
      <Link
        href={`/surah/${surah.number}`}
        className="group relative flex flex-col h-full overflow-hidden rounded-2xl border border-cream-dark bg-white p-4 shadow-sm hover:border-gold/40 hover:shadow-lg transition-all duration-300"
      >
        {/* Watermark */}
        <span
          className="pointer-events-none absolute -right-2 -bottom-1 max-w-[85%] text-right text-[2.75rem] sm:text-4xl font-bold leading-none text-navy/[0.04] select-none truncate"
          aria-hidden
        >
          {surah.englishNameTranslation.split(" ")[0]}
        </span>

        <div className="relative flex items-start justify-between gap-2 mb-3">
          <span
            className="font-arabic text-lg text-navy-light/80 tabular-nums"
            dir="rtl"
          >
            {toArabicNumeral(surah.number)}
          </span>
          <span
            className={cn("h-2.5 w-2.5 rounded-full shrink-0 mt-1", STATUS_DOT[status])}
            title={
              status === "completed"
                ? "Completed"
                : status === "progress"
                  ? "In progress"
                  : "Not started"
            }
          />
        </div>

        <div className="relative flex-1 space-y-1 mb-4">
          <p
            className="font-arabic text-2xl text-gold leading-tight group-hover:text-gold-dark transition-colors"
            dir="rtl"
            lang="ar"
          >
            {surah.name}
          </p>
          <p className="text-sm font-semibold text-navy">{surah.englishName}</p>
          <p className="text-xs text-navy-light">
            {surah.numberOfAyahs} Ayahs
          </p>
        </div>

        <div className="relative space-y-2">
          <Badge
            variant={surah.revelationType === "Meccan" ? "gold" : "navy"}
            className="text-[10px]"
          >
            {surah.revelationType}
          </Badge>

          <div>
            <div className="flex justify-between text-[10px] text-navy-light mb-1">
              <span>Progress</span>
              <span>
                {readCount}/{surah.numberOfAyahs}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-cream-dark overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  status === "completed"
                    ? "bg-navy"
                    : status === "progress"
                      ? "bg-gold"
                      : "bg-navy/10"
                )}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}

interface QuickJumpSidebarProps {
  alphabetIndex: Record<string, number>;
}

function QuickJumpSidebar({ alphabetIndex }: QuickJumpSidebarProps) {
  return (
    <aside className="hidden xl:block w-44 shrink-0">
      <div className="sticky top-24 space-y-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-light mb-2">
            A–Z Index
          </p>
          <div className="flex flex-wrap gap-1">
            {ALPHABET.map((letter) => {
              const surahNum = alphabetIndex[letter];
              return (
                <button
                  key={letter}
                  type="button"
                  disabled={!surahNum}
                  onClick={() => surahNum && scrollToSurah(surahNum)}
                  className={cn(
                    "h-7 w-7 rounded-md text-xs font-medium transition-colors",
                    surahNum
                      ? "text-navy hover:bg-gold/20 hover:text-navy"
                      : "text-navy-light/30 cursor-default"
                  )}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-light mb-2">
            Juz 1–30
          </p>
          <div className="grid grid-cols-3 gap-1">
            {Array.from({ length: 30 }, (_, i) => i + 1).map((juz) => (
              <button
                key={juz}
                type="button"
                onClick={() => scrollToSurah(getJuzFirstSurah(juz))}
                className="rounded-md py-1 text-xs font-medium text-navy hover:bg-gold/20 transition-colors"
              >
                {juz}
              </button>
            ))}
          </div>
        </div>
      </div>
    </aside>
  );
}

export interface SurahBrowseProps {
  surahs: Surah[];
  progress: Record<number, number>;
}

export default function SurahBrowse({ surahs, progress }: SurahBrowseProps) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterTab>("all");

  const alphabetIndex = useMemo(() => buildAlphabetIndex(surahs), [surahs]);

  const filteredSurahs = useMemo(() => {
    return surahs.filter((surah) => {
      const readCount = progress[surah.number] ?? 0;
      return matchesSearch(surah, search) && passesFilter(surah, filter, readCount);
    });
  }, [surahs, progress, search, filter]);

  return (
    <div className="flex gap-8">
      <div className="flex-1 min-w-0 space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-navy">Browse Surahs</h1>
          <p className="text-navy-light mt-1">
            All 114 chapters of the Quran
          </p>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-light" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, Arabic, or number…"
            className="w-full rounded-xl border border-cream-dark bg-white py-3 pl-11 pr-4 text-navy placeholder:text-navy-light/50 focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/50"
          />
        </div>

        {/* Filter tabs */}
        <div className="flex flex-wrap gap-2">
          {FILTERS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                filter === id
                  ? "bg-navy text-cream"
                  : "bg-cream-dark text-navy hover:bg-gold/20"
              )}
            >
              {label}
            </button>
          ))}
        </div>

        <p className="text-sm text-navy-light">
          {filteredSurahs.length} surah{filteredSurahs.length !== 1 ? "s" : ""}
        </p>

        {/* Grid */}
        {filteredSurahs.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-cream-dark bg-white/60 py-16 text-center">
            <p className="text-navy-light">No surahs match your search.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pb-10">
            {filteredSurahs.map((surah, index) => (
              <SurahCard
                key={surah.number}
                surah={surah}
                readCount={progress[surah.number] ?? 0}
                index={index}
              />
            ))}
          </div>
        )}
      </div>

      <QuickJumpSidebar alphabetIndex={alphabetIndex} />
    </div>
  );
}
