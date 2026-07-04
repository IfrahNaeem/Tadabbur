"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2, Search } from "lucide-react";
import {
  enrichSearchMatches,
  searchQuran,
  searchQuranUrdu,
  type QuranSearchResult,
  type SearchLanguage,
} from "@/lib/alquran";
import { cn } from "@/lib/utils";
import Card from "@/components/ui/Card";

function ResultSkeleton() {
  return (
    <Card variant="elevated" className="p-5 space-y-3 animate-pulse">
      <div className="h-4 w-32 rounded bg-navy/10" />
      <div className="h-6 w-full rounded bg-navy/10" />
      <div className="h-5 w-full rounded bg-navy/10" />
      <div className="h-4 w-4/5 rounded bg-navy/10" />
    </Card>
  );
}

function SearchResultCard({ result }: { result: QuranSearchResult }) {
  return (
    <Link href={`/verse/${result.surah}/${result.ayah}`}>
      <Card
        variant="elevated"
        className="p-5 space-y-3 hover:ring-2 hover:ring-gold/40 transition-all"
      >
        {result.arabicText && (
          <p
            className="font-arabic text-xl text-navy text-right leading-[2.2]"
            dir="rtl"
            lang="ar"
          >
            {result.arabicText}
          </p>
        )}

        {result.urduText && (
          <p
            className="urdu-text text-xl text-navy leading-[2.2]"
            dir="rtl"
            lang="ur"
          >
            {result.urduText}
          </p>
        )}

        {result.englishText && (
          <p className="text-sm text-navy-light leading-relaxed">
            {result.englishText}
          </p>
        )}

        <p className="text-sm font-semibold text-gold pt-1">
          {result.englishName} · {result.surah}:{result.ayah}
        </p>
      </Card>
    </Link>
  );
}

export default function SearchView() {
  const [language, setLanguage] = useState<SearchLanguage>("english");
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [results, setResults] = useState<QuranSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [totalMatches, setTotalMatches] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query.trim()), 400);
    return () => clearTimeout(timer);
  }, [query]);

  const runSearch = useCallback(async (q: string, lang: SearchLanguage) => {
    if (!q) {
      setResults([]);
      setTotalMatches(0);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const matches =
        lang === "urdu" ? await searchQuranUrdu(q) : await searchQuran(q);
      setTotalMatches(matches.length);
      const enriched = await enrichSearchMatches(matches);
      setResults(enriched);
    } catch (err) {
      setResults([]);
      setTotalMatches(0);
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void runSearch(debouncedQuery, language);
  }, [debouncedQuery, language, runSearch]);

  const isUrdu = language === "urdu";

  return (
    <div className="space-y-6">
      {/* Language toggle */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setLanguage("english")}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200",
            language === "english"
              ? "bg-gold text-navy shadow-sm"
              : "border-2 border-gold/60 text-gold-dark hover:bg-gold/10"
          )}
        >
          Search in English
        </button>
        <button
          type="button"
          onClick={() => setLanguage("urdu")}
          className={cn(
            "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 font-urdu",
            language === "urdu"
              ? "bg-gold text-navy shadow-sm"
              : "border-2 border-gold/60 text-gold-dark hover:bg-gold/10"
          )}
        >
          اردو میں تلاش کریں
        </button>
      </div>

      {/* Search input */}
      <div className="relative">
        <Search
          className={cn(
            "absolute top-1/2 -translate-y-1/2 h-5 w-5 text-navy-light",
            isUrdu ? "right-4" : "left-4"
          )}
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={isUrdu ? "قرآن میں تلاش کریں..." : "Search the Quran..."}
          dir={isUrdu ? "rtl" : "ltr"}
          lang={isUrdu ? "ur" : "en"}
          className={cn(
            "w-full rounded-xl border border-cream-dark bg-white py-3 text-navy",
            "focus:outline-none focus:ring-2 focus:ring-gold/40",
            isUrdu ? "urdu-text pr-12 pl-4 text-right" : "pl-12 pr-4"
          )}
        />
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{error}</p>
      )}

      {loading && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-navy-light text-sm">
            <Loader2 className="h-4 w-4 animate-spin text-gold" />
            Searching...
          </div>
          {Array.from({ length: 4 }).map((_, i) => (
            <ResultSkeleton key={i} />
          ))}
        </div>
      )}

      {!loading && debouncedQuery && results.length === 0 && !error && (
        <p className="text-sm text-navy-light text-center py-8">
          No verses found for &ldquo;{debouncedQuery}&rdquo;.
        </p>
      )}

      {!loading && results.length > 0 && (
        <div className="space-y-3">
          <p className="text-sm text-navy-light">
            {totalMatches} result{totalMatches !== 1 ? "s" : ""}
            {totalMatches > results.length &&
              ` · showing first ${results.length}`}
          </p>
          {results.map((result) => (
            <SearchResultCard
              key={`${result.surah}-${result.ayah}`}
              result={result}
            />
          ))}
        </div>
      )}

      {!loading && !debouncedQuery && (
        <p className="text-sm text-navy-light text-center py-8">
          {isUrdu
            ? "قرآن میں کسی لفظ یا جملے کی تلاش کریں۔"
            : "Search for a word or phrase in the Quran."}
        </p>
      )}
    </div>
  );
}
