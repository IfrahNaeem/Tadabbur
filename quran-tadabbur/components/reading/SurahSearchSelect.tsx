"use client";

import { useMemo, useState } from "react";
import { ChevronDown, Search } from "lucide-react";
import type { Surah } from "@/types";
import { cn } from "@/lib/utils";

type SurahSearchSelectProps = {
  surahs: Surah[];
  value: Surah | null;
  onChange: (surah: Surah) => void;
  className?: string;
};

export default function SurahSearchSelect({
  surahs,
  value,
  onChange,
  className,
}: SurahSearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(query.trim()) ||
        String(s.number).includes(q)
    );
  }, [surahs, query]);

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 rounded-xl border border-cream-dark bg-white px-4 py-3 text-left hover:border-gold/40 transition-colors"
      >
        <span className="min-w-0">
          {value ? (
            <>
              <span className="block text-sm font-medium text-navy">
                {value.number}. {value.englishName}
              </span>
              <span className="block text-xs text-navy-light">
                {value.name} · {value.numberOfAyahs} ayahs
              </span>
            </>
          ) : (
            <span className="text-sm text-navy-light">Search or select Surah…</span>
          )}
        </span>
        <ChevronDown className={cn("h-4 w-4 shrink-0 text-navy-light transition-transform", open && "rotate-180")} />
      </button>

      {open && (
        <div className="absolute z-20 mt-2 w-full rounded-xl border border-cream-dark bg-white shadow-lg overflow-hidden">
          <div className="relative border-b border-cream-dark p-2">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-light" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or number…"
              className="w-full rounded-lg bg-cream/50 py-2 pl-9 pr-3 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/30"
              autoFocus
            />
          </div>
          <ul className="max-h-56 overflow-y-auto p-1">
            {filtered.map((surah) => (
              <li key={surah.number}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(surah);
                    setOpen(false);
                    setQuery("");
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-cream transition-colors",
                    value?.number === surah.number && "bg-cream"
                  )}
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-navy text-cream text-xs font-bold">
                    {surah.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-arabic text-navy text-right text-sm leading-snug">
                      {surah.name}
                    </span>
                    <span className="block text-xs text-navy-light truncate">
                      {surah.englishName} · {surah.numberOfAyahs} ayahs
                    </span>
                  </span>
                </button>
              </li>
            ))}
            {filtered.length === 0 && (
              <li className="px-3 py-4 text-sm text-navy-light text-center">No surahs found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
