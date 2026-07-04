"use client";

import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Star,
  ChevronLeft,
  ChevronRight,
  Minus,
  Plus,
  PenLine,
  BookOpen,
  Link2,
  Loader2,
} from "lucide-react";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import AudioPlayer, { type AudioPlayerHandle } from "@/components/quran/AudioPlayer";
import WordCard from "@/components/quran/WordCard";
import CrossReference from "@/components/quran/CrossReference";
import ShareButton, { type ShareButtonHandle } from "@/components/quran/ShareButton";
import ReflectionCard from "@/components/journal/ReflectionCard";
import { cn } from "@/lib/utils";
import {
  getAyah,
  getAyahTransliteration,
  getSurah,
} from "@/lib/alquran";
import TranslationLanguageSelector from "@/components/quran/TranslationLanguageSelector";
import TranslationText from "@/components/quran/TranslationText";
import VerseTasbeehPanel from "@/components/tasbeeh/VerseTasbeehPanel";
import { usePreferredLanguage } from "@/hooks/usePreferredLanguage";
import {
  createBrowserSupabaseClient,
  getCurrentUser,
  getNotesByVerse,
  addBookmark,
  removeBookmark,
  deleteNote,
  toggleNoteSharing,
} from "@/lib/supabase";
import type { RevelationType, TadabburNote } from "@/types";
import { useToast } from "@/components/ui/Toaster";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface VerseReaderProps {
  surahNum: number;
  ayahNum: number;
  onNext: () => void;
  onPrevious: () => void;
  onTadabbur: () => void;
  onEditNote?: (note: TadabburNote) => void;
  canGoPrevious?: boolean;
  canGoNext?: boolean;
  initialBookmarked?: boolean;
  initialNotes?: TadabburNote[];
}

export interface VerseReaderHandle {
  toggleBookmark: () => Promise<void>;
  toggleAudio: () => void;
  share: () => Promise<void>;
}

type TabId = "tadabbur" | "scholar" | "crossrefs";

const TABS: { id: TabId; label: string; icon: typeof PenLine }[] = [
  { id: "tadabbur", label: "Tadabbur", icon: PenLine },
  { id: "scholar", label: "Scholar Notes", icon: BookOpen },
  { id: "crossrefs", label: "Cross-references", icon: Link2 },
];

const MIN_FONT = 28;
const MAX_FONT = 48;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function splitArabicWords(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

function TabSkeleton() {
  return (
    <div className="space-y-3 animate-pulse">
      <div className="h-4 bg-cream-dark rounded w-3/4" />
      <div className="h-4 bg-cream-dark rounded w-full" />
      <div className="h-4 bg-cream-dark rounded w-5/6" />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const VerseReader = forwardRef<VerseReaderHandle, VerseReaderProps>(
  function VerseReader(
    {
      surahNum,
      ayahNum,
      onNext,
      onPrevious,
      onTadabbur,
      onEditNote,
      canGoPrevious = true,
      canGoNext = true,
      initialBookmarked = false,
      initialNotes = [],
    },
    ref
  ) {
  const { toast } = useToast();
  const audioRef = useRef<AudioPlayerHandle>(null);
  const shareRef = useRef<ShareButtonHandle>(null);
  // Verse data
  const [loading, setLoading] = useState(true);
  const [arabicText, setArabicText] = useState("");
  const [translation, setTranslation] = useState("");
  const [urduTranslation, setUrduTranslation] = useState("");
  const [transliteration, setTransliteration] = useState("");
  const [juz, setJuz] = useState(1);
  const [surahNameAr, setSurahNameAr] = useState("");
  const [surahNameEn, setSurahNameEn] = useState("");
  const [revelationType, setRevelationType] = useState<RevelationType>("Meccan");
  const { language: preferredLanguage, setPreferredLanguage } = usePreferredLanguage();

  // UI state
  const [fontSize, setFontSize] = useState(MIN_FONT);
  const [showTransliteration, setShowTransliteration] = useState(false);
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [bookmarkLoading, setBookmarkLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    position: number;
  } | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>("tadabbur");

  // Tab data
  const [notes, setNotes] = useState<TadabburNote[]>(initialNotes);
  const [notesLoading, setNotesLoading] = useState(false);
  const [scholarNotes, setScholarNotes] = useState<string | null>(null);
  const [scholarLoading, setScholarLoading] = useState(false);
  const [scholarError, setScholarError] = useState<string | null>(null);
  const [audioUrl, setAudioUrl] = useState("");

  // Load verse + surah metadata
  useEffect(() => {
    setLoading(true);

    Promise.all([
      getAyah(surahNum, ayahNum),
      getSurah(surahNum),
      getAyahTransliteration(surahNum, ayahNum),
    ])
      .then(([ayah, surah, translit]) => {
        setArabicText(ayah.text);
        setTranslation(ayah.translation);
        setUrduTranslation(ayah.urdu_translation);
        setTransliteration(translit);
        setJuz(ayah.juz);
        setSurahNameAr(surah.name);
        setSurahNameEn(surah.englishName);
        setRevelationType(surah.revelationType);
        setAudioUrl(ayah.audio);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [surahNum, ayahNum]);

  useEffect(() => {
    setBookmarked(initialBookmarked);
    setNotes(initialNotes);
    setSelectedWord(null);
    setScholarNotes(null);
  }, [surahNum, ayahNum, initialBookmarked, initialNotes]);

  // Auth
  useEffect(() => {
    const supabase = createBrowserSupabaseClient();
    getCurrentUser(supabase).then((user) => {
      if (!user) return;
      setUserId(user.id);
    });
  }, []);

  // Load tadabbur notes
  const loadNotes = useCallback(async () => {
    if (!userId) return;
    setNotesLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const data = await getNotesByVerse(userId, surahNum, ayahNum, supabase);
      setNotes(data);
    } catch {
      setNotes([]);
    } finally {
      setNotesLoading(false);
    }
  }, [userId, surahNum, ayahNum]);

  const handleEditNote = useCallback(
    (note: TadabburNote) => {
      onEditNote?.(note);
    },
    [onEditNote]
  );

  const handleToggleShare = useCallback(
    async (note: TadabburNote) => {
      if (!userId) return;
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
    },
    [toast, userId]
  );

  const handleDeleteNote = useCallback(
    async (note: TadabburNote) => {
      if (!userId) return;
      try {
        const supabase = createBrowserSupabaseClient();
        await deleteNote(note.id, userId, supabase);
        setNotes((prev) => prev.filter((n) => n.id !== note.id));
        toast({ title: "Reflection deleted", variant: "success" });
      } catch (err) {
        toast({
          title: "Could not delete reflection",
          description: err instanceof Error ? err.message : "Try again",
          variant: "error",
        });
      }
    },
    [toast, userId]
  );

  useEffect(() => {
    if (activeTab === "tadabbur") loadNotes();
  }, [activeTab, loadNotes]);

  // Load scholar notes on tab switch
  useEffect(() => {
    if (activeTab !== "scholar" || scholarNotes || !translation) return;

    setScholarLoading(true);
    setScholarError(null);

    fetch("/api/verse/scholar-notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ surahNum, ayahNum, translation }),
    })
      .then(async (res) => {
        if (!res.ok) {
          const data = await res.json();
          throw new Error(data.error ?? "Failed to load scholar notes");
        }
        return res.json();
      })
      .then((data) => setScholarNotes(data.notes))
      .catch((err) => setScholarError(err.message))
      .finally(() => setScholarLoading(false));
  }, [activeTab, scholarNotes, surahNum, ayahNum, translation]);

  // Reset scholar cache when verse changes
  useEffect(() => {
    setScholarNotes(null);
  }, [surahNum, ayahNum]);

  const toggleBookmark = useCallback(async () => {
    if (!userId) {
      toast({
        title: "Sign in required",
        description: "Please sign in to bookmark verses.",
        variant: "error",
      });
      return;
    }
    setBookmarkLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      if (bookmarked) {
        await removeBookmark(userId, surahNum, ayahNum, supabase);
        setBookmarked(false);
      } else {
        await addBookmark(userId, surahNum, ayahNum, undefined, supabase);
        setBookmarked(true);
      }
    } catch (err) {
      toast({
        title: "Bookmark failed",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    } finally {
      setBookmarkLoading(false);
    }
  }, [userId, bookmarked, surahNum, ayahNum, toast]);

  useImperativeHandle(
    ref,
    () => ({
      toggleBookmark,
      toggleAudio: () => audioRef.current?.toggle(),
      share: async () => {
        shareRef.current?.open();
      },
    }),
    [toggleBookmark]
  );

  const arabicWords = splitArabicWords(arabicText);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-3">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
        <p className="text-sm text-navy-light">Loading verse...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* ── SECTION 1: Header bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-cream-dark">
        <div>
          <h1 className="font-arabic text-2xl text-navy leading-tight" dir="rtl" lang="ar">
            {surahNameAr}
          </h1>
          <p className="text-sm text-navy-light mt-0.5">
            {surahNameEn} · Surah {surahNum}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Badge variant="gold">{ayahNum}</Badge>
          <Badge variant="navy">Juz {juz}</Badge>
          <Badge variant="default">{revelationType}</Badge>

          <div className="flex items-center gap-1 ml-2">
            <button
              onClick={toggleBookmark}
              disabled={bookmarkLoading || !userId}
              className="p-2 rounded-lg hover:bg-cream transition-colors disabled:opacity-40"
              aria-label={bookmarked ? "Remove bookmark" : "Bookmark verse"}
            >
              <Star
                className={cn(
                  "h-5 w-5 transition-colors",
                  bookmarked ? "fill-gold text-gold" : "text-navy-light"
                )}
              />
            </button>
            <ShareButton
              ref={shareRef}
              surahNum={surahNum}
              ayahNum={ayahNum}
              arabic={arabicText}
              translation={translation}
              surahName={surahNameEn}
              surahNameArabic={surahNameAr}
              disabled={!arabicText || !translation}
            />
          </div>
        </div>
      </div>

      {/* ── SECTION 2: Arabic text ── */}
      <div className="relative rounded-2xl bg-navy p-6 sm:p-8 shadow-xl">
        {/* Font size controls */}
        <div className="absolute top-4 left-4 flex items-center gap-1">
          <button
            onClick={() => setFontSize((s) => Math.max(MIN_FONT, s - 2))}
            className="p-1.5 rounded-md bg-navy-light/50 text-cream/70 hover:text-cream hover:bg-navy-light transition-colors"
            aria-label="Decrease font size"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="text-xs text-cream/50 w-8 text-center">{fontSize}</span>
          <button
            onClick={() => setFontSize((s) => Math.min(MAX_FONT, s + 2))}
            className="p-1.5 rounded-md bg-navy-light/50 text-cream/70 hover:text-cream hover:bg-navy-light transition-colors"
            aria-label="Increase font size"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <p
          className="font-arabic text-cream leading-[2.2] text-right pt-8"
          dir="rtl"
          lang="ar"
          style={{ fontSize: `${fontSize}px` }}
        >
          {arabicWords.map((word, i) => (
            <button
              key={`${word}-${i}`}
              type="button"
              onClick={() => setSelectedWord({ word, position: i })}
              className={cn(
                "inline mx-1 px-1 rounded-md transition-all duration-200",
                "hover:bg-gold/20 hover:text-gold-light",
                "focus:outline-none focus:ring-2 focus:ring-gold/40"
              )}
            >
              {word}
            </button>
          ))}
        </p>

        <p className="text-center text-xs text-cream/40 mt-6">
          Tap any word to explore its meaning
        </p>
      </div>

      {/* Language selector — below Arabic verse */}
      <TranslationLanguageSelector
        value={preferredLanguage}
        onChange={setPreferredLanguage}
        className="justify-center sm:justify-start"
      />

      {/* Word popup */}
      {selectedWord && (
        <WordCard
          word={selectedWord.word}
          position={selectedWord.position}
          surahNum={surahNum}
          ayahNum={ayahNum}
          verseContext={translation}
          onClose={() => setSelectedWord(null)}
          onLookupWord={(w) => setSelectedWord({ word: w, position: 0 })}
        />
      )}

      {/* ── SECTION 3: Translation & controls ── */}
      <Card variant="elevated" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <label className="text-xs font-semibold uppercase tracking-wide text-navy-light">
            Translation
          </label>
          <p className="text-xs text-navy-light">
            {preferredLanguage === "urdu"
              ? "Maulana Maududi · Tafheem-ul-Quran"
              : preferredLanguage === "both"
                ? "Sahih International + Maududi"
                : "Sahih International"}
          </p>
        </div>

        <div
          className={cn(
            preferredLanguage === "urdu" && "rounded-xl bg-navy p-5 -mx-1"
          )}
        >
          <TranslationText
            language={preferredLanguage}
            english={translation}
            urdu={urduTranslation}
            onNavy={preferredLanguage === "urdu"}
          />
        </div>

        <VerseTasbeehPanel
          surahNum={surahNum}
          ayahNum={ayahNum}
          translation={translation}
        />

        {/* Transliteration toggle */}
        {transliteration && (
          <div>
            <button
              onClick={() => setShowTransliteration((v) => !v)}
              className="text-xs font-medium text-gold hover:text-gold-dark transition-colors"
            >
              {showTransliteration ? "Hide" : "Show"} transliteration
            </button>
            <AnimatePresence>
              {showTransliteration && (
                <motion.p
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-2 text-sm italic text-navy-light leading-relaxed overflow-hidden"
                >
                  {transliteration}
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Audio player */}
        <div className="pt-2 border-t border-cream-dark">
          <AudioPlayer
            ref={audioRef}
            surahNumber={surahNum}
            ayahNumber={ayahNum}
            audioUrl={audioUrl || undefined}
            className="w-full justify-start"
          />
        </div>

        {/* Prev / Next navigation */}
        <div className="flex justify-between pt-2">
          <Button variant="secondary" size="sm" onClick={onPrevious} disabled={!canGoPrevious}>
            <ChevronLeft className="h-4 w-4 mr-1" />
            Previous Ayah
          </Button>
          <Button variant="secondary" size="sm" onClick={onNext} disabled={!canGoNext}>
            Next Ayah
            <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        </div>
      </Card>

      {/* ── SECTION 4: Action tabs ── */}
      <div className="rounded-2xl border border-cream-dark bg-white overflow-hidden shadow-sm">
        {/* Tab bar */}
        <div className="flex border-b border-cream-dark">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "relative flex-1 flex items-center justify-center gap-2 px-4 py-3.5 text-sm font-medium transition-colors",
                activeTab === id
                  ? "text-navy"
                  : "text-navy-light hover:text-navy hover:bg-cream/50"
              )}
            >
              <Icon className="h-4 w-4" />
              <span className="hidden sm:inline">{label}</span>
              {activeTab === id && (
                <motion.div
                  layoutId="verse-tab-indicator"
                  className="absolute bottom-0 inset-x-0 h-0.5 bg-gold"
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="p-5 min-h-[200px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {/* Tab 1: Tadabbur */}
              {activeTab === "tadabbur" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-navy">Your Reflections</h3>
                    <Button size="sm" onClick={onTadabbur}>
                      <PenLine className="h-4 w-4 mr-1" />
                      Write New
                    </Button>
                  </div>

                  {notesLoading ? (
                    <TabSkeleton />
                  ) : notes.length === 0 ? (
                    <div className="text-center py-8 space-y-2">
                      <PenLine className="h-8 w-8 text-navy-light/30 mx-auto" />
                      <p className="text-sm text-navy-light">No tadabbur notes yet for this verse.</p>
                      <Button variant="ghost" size="sm" onClick={onTadabbur}>
                        Write your first reflection
                      </Button>
                    </div>
                  ) : (
                    <ul className="space-y-3">
                      {notes.map((note) => (
                        <ReflectionCard
                          key={note.id}
                          note={note}
                          onEdit={handleEditNote}
                          onToggleShare={handleToggleShare}
                          onDelete={handleDeleteNote}
                        />
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Tab 2: Scholar Notes */}
              {activeTab === "scholar" && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-navy flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-gold" />
                    Classical Tafsir Summary
                  </h3>
                  {scholarLoading ? (
                    <TabSkeleton />
                  ) : scholarError ? (
                    <p className="text-sm text-red-600 bg-red-50 rounded-lg p-3">{scholarError}</p>
                  ) : scholarNotes ? (
                    <div className="rounded-xl bg-cream p-4 border-l-4 border-gold">
                      <p className="text-sm text-navy leading-relaxed whitespace-pre-line">
                        {scholarNotes}
                      </p>
                    </div>
                  ) : null}
                </div>
              )}

              {/* Tab 3: Cross-references */}
              {activeTab === "crossrefs" && arabicText && translation && (
                <CrossReference
                  surahNum={surahNum}
                  ayahNum={ayahNum}
                  ayahText={arabicText}
                  translation={translation}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
});

export default VerseReader;
