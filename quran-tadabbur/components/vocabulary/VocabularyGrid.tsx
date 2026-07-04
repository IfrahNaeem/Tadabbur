"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Layers, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";
import { createBrowserSupabaseClient, getCurrentUser, getVocabulary } from "@/lib/supabase";
import type { VocabularyEntry } from "@/types";
import Card from "@/components/ui/Card";

function Flashcard({ entry }: { entry: VocabularyEntry }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      className="w-full text-left perspective-1000"
    >
      <div
        className={cn(
          "relative min-h-[160px] rounded-2xl border border-navy/10 p-5 transition-transform duration-500 preserve-3d",
          flipped && "[transform:rotateY(180deg)]"
        )}
        style={{ transformStyle: "preserve-3d" }}
      >
        <div
          className="absolute inset-0 rounded-2xl bg-white p-5 flex flex-col items-center justify-center backface-hidden"
          style={{ backfaceVisibility: "hidden" }}
        >
          <p className="font-arabic text-3xl text-navy mb-2" dir="rtl">
            {entry.word}
          </p>
          {entry.transliteration && (
            <p className="text-sm text-navy-light italic">{entry.transliteration}</p>
          )}
          <p className="text-xs text-gold mt-3">Tap to reveal meaning</p>
        </div>
        <div
          className="absolute inset-0 rounded-2xl bg-navy p-5 flex flex-col items-center justify-center text-cream [transform:rotateY(180deg)]"
          style={{ backfaceVisibility: "hidden" }}
        >
          <p className="text-sm font-semibold text-center mb-2">{entry.meaning ?? "—"}</p>
          {entry.urdu_meaning && (
            <p className="font-urdu text-lg text-center leading-relaxed" dir="rtl">
              {entry.urdu_meaning}
            </p>
          )}
          {entry.root_letters && (
            <p className="text-xs text-gold mt-3">Root: {entry.root_letters}</p>
          )}
        </div>
      </div>
    </button>
  );
}

function VocabCard({ entry }: { entry: VocabularyEntry }) {
  return (
    <Card variant="elevated" className="p-4 space-y-2">
      <p className="font-arabic text-2xl text-navy text-center" dir="rtl">
        {entry.word}
      </p>
      {entry.transliteration && (
        <p className="text-sm text-navy-light italic text-center">{entry.transliteration}</p>
      )}
      <p className="text-sm text-navy text-center">{entry.meaning ?? "—"}</p>
      {entry.urdu_meaning && (
        <p className="font-urdu text-base text-navy-light text-center leading-relaxed" dir="rtl">
          {entry.urdu_meaning}
        </p>
      )}
      <div className="flex items-center justify-between pt-2 border-t border-cream-dark">
        {entry.root_letters ? (
          <span className="text-xs rounded-full bg-gold/15 text-gold-dark px-2 py-0.5">
            {entry.root_letters}
          </span>
        ) : (
          <span />
        )}
        <span className="text-xs text-navy-light">
          {entry.surah_num}:{entry.ayah_num}
        </span>
      </div>
    </Card>
  );
}

export default function VocabularyGrid() {
  const [entries, setEntries] = useState<VocabularyEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [rootFilter, setRootFilter] = useState("");
  const [flashcardMode, setFlashcardMode] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const user = await getCurrentUser();
      if (!user) {
        setEntries([]);
        return;
      }
      const supabase = createBrowserSupabaseClient();
      const data = await getVocabulary(user.id, supabase);
      setEntries(data);
    } catch {
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const roots = useMemo(() => {
    const set = new Set<string>();
    entries.forEach((e) => {
      if (e.root_letters) set.add(e.root_letters);
    });
    return Array.from(set).sort();
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (rootFilter && e.root_letters !== rootFilter) return false;
      if (!q) return true;
      return (
        e.word.includes(q) ||
        (e.transliteration?.toLowerCase().includes(q) ?? false) ||
        (e.meaning?.toLowerCase().includes(q) ?? false) ||
        (e.urdu_meaning?.includes(q) ?? false) ||
        (e.root_letters?.includes(q) ?? false)
      );
    });
  }, [entries, search, rootFilter]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-40 rounded-2xl bg-navy/5 animate-pulse" />
        ))}
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <Card variant="elevated" className="p-10 text-center">
        <p className="text-navy font-semibold mb-2">No saved words yet</p>
        <p className="text-sm text-navy-light">
          Tap any word while reading a verse and choose &quot;Save to vocabulary&quot;.
        </p>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-light" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search words, meanings, roots..."
            className="w-full rounded-xl border border-cream-dark bg-white pl-10 pr-4 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>
        <select
          value={rootFilter}
          onChange={(e) => setRootFilter(e.target.value)}
          className="rounded-xl border border-cream-dark bg-white px-4 py-2.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
        >
          <option value="">All roots</option>
          {roots.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setFlashcardMode((m) => !m)}
          className={cn(
            "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors",
            flashcardMode
              ? "bg-gold text-navy"
              : "border border-navy/15 text-navy hover:bg-cream"
          )}
        >
          <Layers className="h-4 w-4" />
          {flashcardMode ? "Grid view" : "Flashcards"}
        </button>
      </div>

      <p className="text-sm text-navy-light">
        {filtered.length} word{filtered.length !== 1 ? "s" : ""}
        {rootFilter && ` · root ${rootFilter}`}
      </p>

      {filtered.length === 0 ? (
        <Card variant="elevated" className="p-8 text-center text-navy-light text-sm">
          No words match your search.
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setRootFilter("");
            }}
            className="ml-2 text-gold-dark hover:text-gold inline-flex items-center gap-1"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((entry) =>
            flashcardMode ? (
              <Flashcard key={entry.id} entry={entry} />
            ) : (
              <VocabCard key={entry.id} entry={entry} />
            )
          )}
        </div>
      )}
    </div>
  );
}
