"use client";

import { useCallback, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { format, parseISO } from "date-fns";
import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Download,
  Flame,
  PenLine,
  Search,
  X,
} from "lucide-react";
import type { Surah, TadabburNote } from "@/types";
import TadabburEditor from "@/components/journal/TadabburEditor";
import SurahPicker from "@/components/journal/SurahPicker";
import JournalEntryCard from "@/components/journal/JournalEntryCard";
import TadabburIntro from "@/components/journal/TadabburIntro";
import Button from "@/components/ui/Button";
import {
  createBrowserSupabaseClient,
  deleteNote,
  getAllNotesByUser,
  toggleNoteSharing,
} from "@/lib/supabase";
import {
  exportJournalAsPdf,
  JOURNAL_TAG_FILTERS,
  type JournalPrivacyFilter,
  type JournalSort,
  type SurahNameInfo,
} from "@/lib/journalExport";
import {
  LANGUAGE_FILTER_OPTIONS,
  matchesLanguageFilter,
  noteLanguage,
  type LanguageFilter,
} from "@/lib/reflectionLanguages";
import { useToast } from "@/components/ui/Toaster";
import { cn } from "@/lib/utils";

type EditorContext = {
  surahNum: number;
  ayahNum: number;
  translation: string;
  urduTranslation: string;
  existingNote?: TadabburNote;
};

export type JournalViewProps = {
  userId: string;
  initialNotes: TadabburNote[];
  fetchError: string | null;
  surahNames: Record<number, SurahNameInfo>;
  surahs: Surah[];
  streak: number;
  uniqueSurahCount: number;
  claudeInsightCount: number;
};

function groupByMonth(notes: TadabburNote[]): { label: string; notes: TadabburNote[] }[] {
  const groups = new Map<string, TadabburNote[]>();
  for (const note of notes) {
    const label = format(parseISO(note.created_at), "MMMM yyyy");
    const list = groups.get(label) ?? [];
    list.push(note);
    groups.set(label, list);
  }
  return Array.from(groups.entries()).map(([label, monthNotes]) => ({
    label,
    notes: monthNotes,
  }));
}

export default function JournalView({
  userId,
  initialNotes,
  fetchError,
  surahNames,
  surahs,
  streak,
  uniqueSurahCount,
}: JournalViewProps) {
  const { toast } = useToast();
  const [notes, setNotes] = useState(initialNotes);
  const [search, setSearch] = useState("");
  const [tagFilter, setTagFilter] = useState<(typeof JOURNAL_TAG_FILTERS)[number]["id"]>("all");
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>("all");
  const [privacyFilter, setPrivacyFilter] = useState<JournalPrivacyFilter>("all");
  const [sort, setSort] = useState<JournalSort>("newest");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorCtx, setEditorCtx] = useState<EditorContext | null>(null);
  const [mounted] = useState(() => typeof window !== "undefined");

  const refetchNotes = useCallback(async () => {
    const supabase = createBrowserSupabaseClient();
    const data = await getAllNotesByUser(userId, supabase);
    setNotes(data);
  }, [userId]);

  const filteredNotes = useMemo(() => {
    let list = [...notes];
    const q = search.trim().toLowerCase();

    if (q) {
      list = list.filter((n) => {
        const surah = surahNames[n.surah_num]?.english.toLowerCase() ?? "";
        return (
          n.content.toLowerCase().includes(q) ||
          (n.urdu_content?.toLowerCase().includes(q) ?? false) ||
          n.tag.includes(q) ||
          surah.includes(q) ||
          `${n.surah_num}:${n.ayah_num}`.includes(q)
        );
      });
    }

    if (tagFilter !== "all") {
      list = list.filter((n) => n.tag === tagFilter);
    }

    if (languageFilter !== "all") {
      list = list.filter((n) =>
        matchesLanguageFilter(noteLanguage(n), languageFilter)
      );
    }

    if (privacyFilter === "shared") {
      list = list.filter((n) => n.is_shared);
    } else if (privacyFilter === "private") {
      list = list.filter((n) => !n.is_shared);
    }

    switch (sort) {
      case "oldest":
        list.sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        );
        break;
      case "surah":
        list.sort((a, b) =>
          a.surah_num !== b.surah_num
            ? a.surah_num - b.surah_num
            : a.ayah_num - b.ayah_num
        );
        break;
      case "tag":
        list.sort((a, b) => a.tag.localeCompare(b.tag));
        break;
      default:
        list.sort(
          (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
    }

    return list;
  }, [notes, search, tagFilter, languageFilter, privacyFilter, sort, surahNames]);

  const grouped = useMemo(() => groupByMonth(filteredNotes), [filteredNotes]);

  const openNewReflection = () => setPickerOpen(true);

  const openEditor = (ctx: EditorContext) => {
    setEditorCtx(ctx);
    setEditorOpen(true);
  };

  const handleStartReflecting = (payload: {
    surahNum: number;
    ayahNum: number;
    translation: string;
    urduTranslation: string;
  }) => {
    openEditor({ ...payload, existingNote: undefined });
  };

  const handleEdit = async (note: TadabburNote) => {
    try {
      const { getAyah } = await import("@/lib/alquran");
      const ayah = await getAyah(note.surah_num, note.ayah_num);
      openEditor({
        surahNum: note.surah_num,
        ayahNum: note.ayah_num,
        translation: ayah.translation,
        urduTranslation: ayah.urdu_translation,
        existingNote: note,
      });
    } catch {
      openEditor({
        surahNum: note.surah_num,
        ayahNum: note.ayah_num,
        translation: "",
        urduTranslation: "",
        existingNote: note,
      });
    }
  };

  const handleToggleShare = async (note: TadabburNote) => {
    try {
      const supabase = createBrowserSupabaseClient();
      const updated = await toggleNoteSharing(userId, note.id, supabase);
      setNotes((prev) => prev.map((n) => (n.id === note.id ? updated : n)));
      toast({
        title: updated.is_shared ? "Shared with Ummah 🌙" : "Removed from community feed",
        variant: "success",
      });
    } catch (err) {
      toast({
        title: "Could not update sharing",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    }
  };

  const handleDelete = async (note: TadabburNote) => {
    try {
      const supabase = createBrowserSupabaseClient();
      await deleteNote(note.id, userId, supabase);
      setNotes((prev) => prev.filter((n) => n.id !== note.id));
      toast({ title: "Reflection deleted", variant: "success" });
    } catch (err) {
      toast({
        title: "Could not delete",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    }
  };

  const handleEditorSave = async () => {
    setEditorOpen(false);
    setEditorCtx(null);
    await refetchNotes();
    toast({ title: "Reflection saved", variant: "success" });
  };

  const handleExport = () => {
    if (notes.length === 0) {
      toast({ title: "Nothing to export yet", variant: "error" });
      return;
    }
    exportJournalAsPdf(notes, surahNames);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto pb-12">
      {process.env.NODE_ENV === "development" && fetchError && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-700">
          <strong>Dev error:</strong> {fetchError}
        </div>
      )}

      <TadabburIntro />

      {/* Header stats */}
      <div className="rounded-2xl bg-navy text-cream p-6 shadow-lg space-y-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <BookOpen className="h-7 w-7 text-gold" />
            My Tadabbur Journal
          </h1>
          <p className="text-cream/70 text-sm mt-1">
            Your personal Quran reflection journey
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <span className="rounded-full bg-navy-light border border-gold/30 px-4 py-1.5 text-sm font-semibold">
            {notes.length} Reflection{notes.length === 1 ? "" : "s"}
          </span>
          <span className="rounded-full bg-navy-light border border-gold/30 px-4 py-1.5 text-sm font-semibold">
            {uniqueSurahCount} Surah{uniqueSurahCount === 1 ? "" : "s"}
          </span>
          <span className="rounded-full bg-navy-light border border-gold/30 px-4 py-1.5 text-sm font-semibold inline-flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-gold" />
            {streak} day streak
          </span>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <Button
          type="button"
          variant="primary"
          className="flex-1"
          onClick={openNewReflection}
        >
          <PenLine className="h-4 w-4 mr-2" />
          Write New Reflection
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="flex-1"
          onClick={handleExport}
        >
          <Download className="h-4 w-4 mr-2" />
          Export as PDF
        </Button>
      </div>

      {/* Search & filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-light" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reflections..."
            className="w-full rounded-xl border border-cream-dark bg-white py-2.5 pl-10 pr-4 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {JOURNAL_TAG_FILTERS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTagFilter(tab.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                tagFilter === tab.id
                  ? "bg-gold text-navy"
                  : "bg-white border border-cream-dark text-navy-light hover:border-gold/40"
              )}
            >
              {tab.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setPrivacyFilter((p) => (p === "shared" ? "all" : "shared"))
            }
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              privacyFilter === "shared"
                ? "bg-gold text-navy"
                : "bg-white border border-cream-dark text-navy-light hover:border-gold/40"
            )}
          >
            🌍 Shared
          </button>
          <button
            type="button"
            onClick={() =>
              setPrivacyFilter((p) => (p === "private" ? "all" : "private"))
            }
            className={cn(
              "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
              privacyFilter === "private"
                ? "bg-gold text-navy"
                : "bg-white border border-cream-dark text-navy-light hover:border-gold/40"
            )}
          >
            🔒 Private
          </button>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-navy-light shrink-0">Language:</span>
          {LANGUAGE_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLanguageFilter(opt.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors",
                languageFilter === opt.id
                  ? "bg-navy text-cream"
                  : "bg-white border border-cream-dark text-navy-light hover:border-gold/40",
                opt.id === "urdu" && "font-urdu"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="journal-sort" className="text-xs text-navy-light shrink-0">
            Sort:
          </label>
          <select
            id="journal-sort"
            value={sort}
            onChange={(e) => setSort(e.target.value as JournalSort)}
            className="rounded-lg border border-cream-dark bg-white px-3 py-1.5 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="surah">By Surah</option>
            <option value="tag">By Tag</option>
          </select>
        </div>
      </div>

      {/* Entries */}
      {notes.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-cream-dark bg-white/60 p-12 text-center space-y-4">
          <BookOpen className="h-14 w-14 text-gold/40 mx-auto" />
          <div>
            <h2 className="text-xl font-bold text-navy">Your journal is waiting</h2>
            <p className="text-sm text-navy-light mt-2 max-w-sm mx-auto leading-relaxed">
              Every great Muslim scholar kept notes on the Quran. Start yours today.
            </p>
          </div>
          <Button type="button" variant="primary" onClick={openNewReflection}>
            Write your first reflection
          </Button>
        </div>
      ) : filteredNotes.length === 0 ? (
        <p className="text-center text-navy-light py-12">No reflections match your filters.</p>
      ) : (
        <div className="space-y-8">
          {grouped.map(({ label, notes: monthNotes }) => (
            <section key={label}>
              <h2 className="text-sm font-semibold text-navy-light border-b border-cream-dark pb-2 mb-4">
                {label}
              </h2>
              <ul className="space-y-4">
                {monthNotes.map((note) => (
                  <li key={note.id}>
                    <JournalEntryCard
                      note={note}
                      surahInfo={surahNames[note.surah_num]}
                      onEdit={handleEdit}
                      onToggleShare={handleToggleShare}
                      onDelete={handleDelete}
                    />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      <SurahPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        surahs={surahs}
        onStartReflecting={handleStartReflecting}
      />

      {mounted &&
        editorOpen &&
        editorCtx &&
        createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 backdrop-blur-sm"
              onClick={() => setEditorOpen(false)}
            >
              <motion.div
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={{ type: "spring", damping: 28, stiffness: 320 }}
                onClick={(e) => e.stopPropagation()}
                className="relative w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl bg-cream shadow-2xl"
              >
                <div className="sticky top-0 z-10 flex items-center justify-between border-b border-cream-dark bg-cream px-4 py-3">
                  <p className="text-sm font-semibold text-navy">
                    {editorCtx.existingNote ? "Edit reflection" : "New reflection"} —{" "}
                    {editorCtx.surahNum}:{editorCtx.ayahNum}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditorOpen(false)}
                    className="p-2 rounded-lg text-navy-light hover:bg-cream-dark"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-4">
                  <TadabburEditor
                    key={editorCtx.existingNote?.id ?? `${editorCtx.surahNum}-${editorCtx.ayahNum}-new`}
                    surahNum={editorCtx.surahNum}
                    ayahNum={editorCtx.ayahNum}
                    ayahTranslation={editorCtx.translation}
                    ayahUrduTranslation={editorCtx.urduTranslation}
                    existingNote={editorCtx.existingNote}
                    onSave={() => void handleEditorSave()}
                    onClose={() => setEditorOpen(false)}
                  />
                </div>
              </motion.div>
            </motion.div>
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
