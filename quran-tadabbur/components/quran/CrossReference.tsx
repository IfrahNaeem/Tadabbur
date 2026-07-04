"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Link2, Loader2, RefreshCw } from "lucide-react";
import type { CrossReference as CrossReferenceType, CrossReferenceConnectionType } from "@/types";
import { cn } from "@/lib/utils";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import { getAllSurahs, getAyah } from "@/lib/alquran";

type FilterId = "all" | CrossReferenceConnectionType;

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "all", label: "All" },
  { id: "word", label: "Same word" },
  { id: "theme", label: "Same theme" },
  { id: "story", label: "Same story" },
];

type EnrichedReference = CrossReferenceType & {
  surahName: string;
  arabicSnippet: string;
  translationLine: string;
};

export interface CrossReferenceProps {
  surahNum: number;
  ayahNum: number;
  ayahText: string;
  translation: string;
}

function isValidCrossReference(
  ref: CrossReferenceType | null | undefined
): ref is CrossReferenceType {
  return (
    !!ref &&
    typeof ref.concept === "string" &&
    ref.concept.length > 0 &&
    typeof ref.explanation === "string" &&
    ref.explanation.length > 0 &&
    typeof ref.related_surah === "number" &&
    typeof ref.related_ayah === "number"
  );
}

function firstArabicWords(text: string, count = 6) {
  return text.trim().split(/\s+/).filter(Boolean).slice(0, count).join(" ");
}

function firstTranslationLine(text: string) {
  const match = text.match(/^[^\n.!?]+[.!?]?/);
  return match ? match[0].trim() : text.trim();
}

function ReferenceSkeleton() {
  return (
    <div className="rounded-xl border border-cream-dark bg-white p-4 space-y-3 animate-pulse">
      <div className="h-6 w-24 rounded-full bg-navy/10" />
      <div className="h-4 w-40 rounded bg-navy/10" />
      <div className="h-5 w-full rounded bg-navy/10" />
      <div className="h-4 w-full rounded bg-navy/10" />
      <div className="h-4 w-3/4 rounded bg-navy/10" />
      <div className="h-9 w-full rounded-lg bg-navy/10" />
    </div>
  );
}

function EmptyMessage({ message }: { message: string }) {
  return (
    <p className="text-sm text-navy-light text-center py-6">{message}</p>
  );
}

function ReferenceCard({
  crossRef,
  index,
}: {
  crossRef: EnrichedReference;
  index: number;
}) {
  if (!isValidCrossReference(crossRef)) return null;

  const relatedSurah = crossRef?.related_surah;
  const relatedAyah = crossRef?.related_ayah;
  const arabicSnippet = crossRef?.arabicSnippet ?? "";

  return (
    <motion.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.08, ease: "easeOut" }}
      className="rounded-xl border border-cream-dark bg-white p-4 shadow-sm hover:shadow-md hover:border-gold/30 transition-all"
    >
      <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-xs font-semibold text-navy mb-3">
        {crossRef?.concept}
      </span>

      <p className="text-sm font-semibold text-navy mb-2">
        Surah {crossRef?.surahName} {relatedSurah}:{relatedAyah}
      </p>

      {arabicSnippet && (
        <p
          className="font-arabic text-base text-navy text-right leading-loose mb-2"
          dir="rtl"
          lang="ar"
        >
          {arabicSnippet}
          {arabicSnippet.split(/\s+/).length >= 6 ? "…" : ""}
        </p>
      )}

      {crossRef?.translationLine && (
        <p className="text-sm text-navy-light italic mb-3">{crossRef.translationLine}</p>
      )}

      {crossRef?.explanation && (
        <p className="text-sm text-navy leading-relaxed mb-4">{crossRef.explanation}</p>
      )}

      {relatedSurah != null && relatedAyah != null && (
        <Link
          href={`/verse/${relatedSurah}/${relatedAyah}`}
          className="block w-full rounded-lg bg-navy px-4 py-2.5 text-center text-sm font-semibold text-cream hover:bg-navy-light transition-colors"
        >
          Read this verse
        </Link>
      )}
    </motion.li>
  );
}

export default function CrossReference({
  surahNum,
  ayahNum,
  ayahText,
  translation,
}: CrossReferenceProps) {
  const [references, setReferences] = useState<EnrichedReference[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasError, setHasError] = useState(false);
  const [filter, setFilter] = useState<FilterId>("all");

  const enrichReferences = useCallback(
    async (refs: CrossReferenceType[]): Promise<EnrichedReference[]> => {
      const validRefs = refs.filter(isValidCrossReference);
      if (validRefs.length === 0) return [];

      const surahs = await getAllSurahs();
      const nameMap = new Map(surahs.map((s) => [s.number, s.englishName]));

      const enriched = await Promise.all(
        validRefs.map(async (ref) => {
          try {
            const ayah = await getAyah(ref.related_surah, ref.related_ayah);
            return {
              ...ref,
              surahName: nameMap.get(ref.related_surah) ?? `Surah ${ref.related_surah}`,
              arabicSnippet: firstArabicWords(ayah.text),
              translationLine: firstTranslationLine(ayah.translation),
            } satisfies EnrichedReference;
          } catch {
            return {
              ...ref,
              surahName: nameMap.get(ref.related_surah) ?? `Surah ${ref.related_surah}`,
              arabicSnippet: "",
              translationLine: "",
            } satisfies EnrichedReference;
          }
        })
      );

      return enriched.filter(isValidCrossReference);
    },
    []
  );

  const loadReferences = useCallback(
    async (refresh: boolean) => {
      if (refresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setHasError(false);

      try {
        if (!refresh) {
          const supabase = createBrowserSupabaseClient();
          const { data, error: cacheError } = await supabase
            .from("cross_references")
            .select("*")
            .eq("source_surah", surahNum)
            .eq("source_ayah", ayahNum)
            .order("created_at", { ascending: true });

          if (cacheError) throw new Error(cacheError.message);

          const cached = (data ?? []).filter(isValidCrossReference);
          if (cached.length > 0) {
            const enriched = await enrichReferences(cached);
            setReferences(enriched.filter(isValidCrossReference));
            return;
          }
        }

        const res = await fetch("/api/verse/cross-references", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            surahNum,
            ayahNum,
            ayahText,
            translation,
            refresh,
          }),
        });

        if (!res.ok) {
          const payload = await res.json();
          throw new Error(payload.error ?? "Failed to load cross-references");
        }

        const payload = await res.json();
        const rawRefs = Array.isArray(payload.references) ? payload.references : [];
        const enriched = await enrichReferences(rawRefs.filter(isValidCrossReference));
        setReferences(enriched.filter(isValidCrossReference));
      } catch (err) {
        setHasError(true);
        setReferences([]);
        setError(err instanceof Error ? err.message : "Something went wrong");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [surahNum, ayahNum, ayahText, translation, enrichReferences]
  );

  useEffect(() => {
    if (!ayahText || !translation) return;
    setReferences([]);
    setFilter("all");
    loadReferences(false);
  }, [surahNum, ayahNum, ayahText, translation, loadReferences]);

  const filteredReferences = useMemo(() => {
    const valid = references.filter(isValidCrossReference);
    if (filter === "all") return valid;
    return valid.filter((ref) => ref?.connection_type === filter);
  }, [references, filter]);

  if (hasError && !loading && references.length === 0) {
    return (
      <div className="space-y-4">
        <h3 className="text-sm font-semibold text-navy flex items-center gap-2">
          <Link2 className="h-4 w-4 text-gold" />
          Connected Ayahs
        </h3>
        <EmptyMessage message="No cross-references available. Try refreshing or check back later." />
        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{error}</p>
        )}
      </div>
    );
  }

  if (!loading && references.length === 0 && !error) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-navy flex items-center gap-2">
            <Link2 className="h-4 w-4 text-gold" />
            Connected Ayahs
          </h3>
          <button
            type="button"
            onClick={() => loadReferences(true)}
            disabled={refreshing}
            className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gold-dark hover:bg-gold/10 transition-colors disabled:opacity-50"
          >
            {refreshing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" />
            )}
            Refresh connections
          </button>
        </div>
        <EmptyMessage message="No cross-references found for this verse." />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-navy flex items-center gap-2">
          <Link2 className="h-4 w-4 text-gold" />
          Connected Ayahs
        </h3>
        <button
          type="button"
          onClick={() => loadReferences(true)}
          disabled={loading || refreshing}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-gold-dark hover:bg-gold/10 transition-colors disabled:opacity-50"
        >
          {refreshing ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Refresh connections
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            onClick={() => setFilter(id)}
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
              filter === id
                ? "bg-navy text-cream"
                : "bg-cream-dark text-navy hover:bg-gold/20"
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{error}</p>
      )}

      {loading ? (
        <ul className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <li key={i}>
              <ReferenceSkeleton />
            </li>
          ))}
        </ul>
      ) : filteredReferences.length === 0 ? (
        <EmptyMessage message="No connections match this filter." />
      ) : (
        <AnimatePresence mode="popLayout">
          <ul className="space-y-3">
            {filteredReferences.filter(Boolean).map((crossRef, index) => (
              <ReferenceCard
                key={crossRef?.id ?? `${crossRef?.related_surah}-${crossRef?.related_ayah}-${index}`}
                crossRef={crossRef}
                index={index}
              />
            ))}
          </ul>
        </AnimatePresence>
      )}
    </div>
  );
}
