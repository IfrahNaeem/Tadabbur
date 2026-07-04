"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Star,
  Headphones,
  PenLine,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  X,
} from "lucide-react";
import type { Ayah, TadabburNote } from "@/types";
import { preloadVerseWords, type SurahWithAyahs } from "@/lib/alquran";
import { BISMILLAH_AR, toArabicNumeral } from "@/lib/arabicNumerals";
import { cn } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import TadabburEditor from "@/components/journal/TadabburEditor";
import SurahDisplayOptions from "@/components/surah/SurahDisplayOptions";
import {
  ARABIC_FONT_SIZES,
  useSurahDisplayPrefs,
  type SurahDisplayPrefs,
} from "@/hooks/useSurahDisplayPrefs";
import {
  createBrowserSupabaseClient,
  getCurrentUser,
  addBookmark,
  removeBookmark,
} from "@/lib/supabase";
import { useToast } from "@/components/ui/Toaster";

function indexNotesByAyah(notes: TadabburNote[]): Record<number, TadabburNote> {
  const map: Record<number, TadabburNote> = {};
  for (const note of notes) {
    if (!map[note.ayah_num]) {
      map[note.ayah_num] = note;
    }
  }
  return map;
}

function getJuzRange(ayahs: Ayah[]): string {
  if (ayahs.length === 0) return "—";
  const juzNumbers = ayahs.map((a) => a.juz);
  const min = Math.min(...juzNumbers);
  const max = Math.max(...juzNumbers);
  return min === max ? `Juz ${min}` : `Juz ${min}–${max}`;
}

function findFirstUnreadAyah(totalAyahs: number, readAyahs: number[]): number {
  const readSet = new Set(readAyahs);
  for (let i = 1; i <= totalAyahs; i++) {
    if (!readSet.has(i)) return i;
  }
  return 1;
}

function previewNote(content: string, max = 120) {
  const t = content.trim();
  return t.length <= max ? t : `${t.slice(0, max).trim()}…`;
}

interface AyahRowProps {
  ayah: Ayah;
  surahNum: number;
  index: number;
  isBookmarked: boolean;
  note?: TadabburNote;
  isPlaying: boolean;
  displayPrefs: SurahDisplayPrefs;
  onBookmarkToggle: () => void;
  onPlayAudio: () => void;
  onOpenEditor: () => void;
  bookmarkLoading: boolean;
}

function AyahRow({
  ayah,
  surahNum,
  index,
  isBookmarked,
  note,
  isPlaying,
  displayPrefs,
  onBookmarkToggle,
  onPlayAudio,
  onOpenEditor,
  bookmarkLoading,
}: AyahRowProps) {
  const arabicStyle = ARABIC_FONT_SIZES[displayPrefs.fontSize];

  return (
    <article
      id={`ayah-${ayah.numberInSurah}`}
      className={cn(
        "scroll-mt-24 px-4 sm:px-6 py-6 border-b border-cream-dark/60",
        index % 2 === 0 ? "bg-white" : "bg-cream/30"
      )}
    >
      <div className="space-y-4">
        <AnimatePresence mode="wait">
          {displayPrefs.showArabic && (
            <motion.div
              key="arabic"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Link href={`/verse/${surahNum}/${ayah.numberInSurah}`} className="block group">
                <p
                  className="font-quran text-navy text-right group-hover:text-gold-dark transition-colors"
                  dir="rtl"
                  lang="ar"
                  style={{
                    fontSize: arabicStyle.fontSize,
                    lineHeight: arabicStyle.lineHeight,
                    wordSpacing: arabicStyle.wordSpacing,
                    letterSpacing: 0,
                  }}
                >
                  {ayah.text}{" "}
                  <span className="ayah-end-marker" aria-label={`Ayah ${ayah.numberInSurah}`}>
                    <span className="ayah-end-symbol">۝</span>
                    <span className="ayah-end-num">{toArabicNumeral(ayah.numberInSurah)}</span>
                  </span>
                </p>
              </Link>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {(displayPrefs.showEnglish || displayPrefs.showUrdu) && (
            <motion.div
              key={`${displayPrefs.showEnglish}-${displayPrefs.showUrdu}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-3 pl-0 sm:pl-2 border-l-0 sm:border-l-2 border-gold/20"
            >
              {displayPrefs.showEnglish && ayah.translation && (
                <p className="text-sm sm:text-base text-navy-light leading-relaxed">
                  {ayah.translation}
                </p>
              )}

              {displayPrefs.showEnglish && displayPrefs.showUrdu && ayah.translation && ayah.urdu_translation && (
                <div className="h-px bg-gold/30 w-full max-w-md" />
              )}

              {displayPrefs.showUrdu && ayah.urdu_translation && (
                <p className="urdu-nastaliq text-navy" dir="rtl" lang="ur">
                  {ayah.urdu_translation}
                </p>
              )}

              {displayPrefs.showUrdu && !ayah.urdu_translation && (
                <p className="text-sm text-navy-light">Urdu translation unavailable.</p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-1 pt-1">
          <button
            type="button"
            onClick={onBookmarkToggle}
            disabled={bookmarkLoading}
            className="p-2 rounded-lg text-navy-light hover:bg-cream-dark hover:text-navy transition-colors disabled:opacity-50"
            aria-label={isBookmarked ? "Remove bookmark" : "Bookmark ayah"}
          >
            <Star
              className={cn(
                "h-4 w-4",
                isBookmarked ? "fill-gold text-gold" : "text-navy-light"
              )}
            />
          </button>

          <button
            type="button"
            onClick={onPlayAudio}
            className={cn(
              "p-2 rounded-lg transition-colors",
              isPlaying
                ? "bg-gold/20 text-gold-dark"
                : "text-navy-light hover:bg-cream-dark hover:text-navy"
            )}
            aria-label="Play recitation"
          >
            <Headphones className="h-4 w-4" />
          </button>

          <div className="relative group/pen">
            <button
              type="button"
              onClick={onOpenEditor}
              className={cn(
                "p-2 rounded-lg transition-colors",
                note
                  ? "text-gold hover:bg-gold/10"
                  : "text-navy-light hover:bg-cream-dark hover:text-navy"
              )}
              aria-label="Write tadabbur"
            >
              <PenLine className={cn("h-4 w-4", note && "stroke-[2.5]")} />
            </button>

            {note && (
              <div className="pointer-events-none absolute bottom-full left-0 mb-2 z-10 hidden group-hover/pen:block w-64 max-w-[calc(100vw-2rem)]">
                <div className="rounded-lg border border-gold/30 bg-white px-3 py-2 shadow-lg text-xs text-navy leading-relaxed">
                  <p className="font-semibold text-gold-dark mb-1">Your reflection</p>
                  {previewNote(note.content)}
                </div>
              </div>
            )}
          </div>

          <Link
            href={`/verse/${surahNum}/${ayah.numberInSurah}`}
            className="ml-auto text-xs font-semibold text-gold-dark hover:underline"
          >
            Read verse →
          </Link>
        </div>
      </div>
    </article>
  );
}

export interface SurahReaderProps {
  surah: SurahWithAyahs;
  initialNotes: TadabburNote[];
  bookmarkedAyahs: number[];
  readAyahs: number[];
}

export default function SurahReader({
  surah,
  initialNotes,
  bookmarkedAyahs,
  readAyahs,
}: SurahReaderProps) {
  const { toast } = useToast();
  const { prefs, updatePrefs } = useSurahDisplayPrefs();
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const [notesByAyah, setNotesByAyah] = useState(() => indexNotesByAyah(initialNotes));
  const [bookmarked, setBookmarked] = useState<Set<number>>(() => new Set(bookmarkedAyahs));
  const [bookmarkLoadingAyah, setBookmarkLoadingAyah] = useState<number | null>(null);
  const [editorAyah, setEditorAyah] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const [playingAyah, setPlayingAyah] = useState<number | null>(null);
  const [jumpInput, setJumpInput] = useState("");

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const ayahNumbers = surah.ayahs.slice(0, 10).map((a) => a.numberInSurah);
    const timer = window.setTimeout(() => {
      void (async () => {
        for (const ayahNum of ayahNumbers) {
          preloadVerseWords(surah.number, ayahNum);
          await new Promise((r) => setTimeout(r, 100));
        }
      })();
    }, 2000);
    return () => window.clearTimeout(timer);
  }, [surah.number, surah.ayahs]);

  const juzRange = useMemo(() => getJuzRange(surah.ayahs), [surah.ayahs]);
  const firstUnread = useMemo(
    () => findFirstUnreadAyah(surah.numberOfAyahs, readAyahs),
    [surah.numberOfAyahs, readAyahs]
  );

  const editorAyahData = editorAyah
    ? surah.ayahs.find((a) => a.numberInSurah === editorAyah)
    : null;

  const handleBookmarkToggle = useCallback(
    async (ayahNum: number) => {
      setBookmarkLoadingAyah(ayahNum);
      try {
        const user = await getCurrentUser();
        if (!user) {
          toast({
            title: "Sign in required",
            description: "Please sign in to bookmark ayahs.",
            variant: "error",
          });
          return;
        }

        const supabase = createBrowserSupabaseClient();
        const isMarked = bookmarked.has(ayahNum);

        if (isMarked) {
          await removeBookmark(user.id, surah.number, ayahNum, supabase);
          setBookmarked((prev) => {
            const next = new Set(prev);
            next.delete(ayahNum);
            return next;
          });
        } else {
          await addBookmark(user.id, surah.number, ayahNum, undefined, supabase);
          setBookmarked((prev) => new Set(prev).add(ayahNum));
        }
      } catch (err) {
        toast({
          title: "Bookmark failed",
          description: err instanceof Error ? err.message : "Try again",
          variant: "error",
        });
      } finally {
        setBookmarkLoadingAyah(null);
      }
    },
    [surah.number, bookmarked, toast]
  );

  const handlePlayAudio = useCallback(
    (ayah: Ayah) => {
      if (playingAyah === ayah.numberInSurah && audioRef.current) {
        audioRef.current.pause();
        setPlayingAyah(null);
        return;
      }

      if (audioRef.current) {
        audioRef.current.pause();
      }

      const audio = new Audio(ayah.audio);
      audioRef.current = audio;
      setPlayingAyah(ayah.numberInSurah);

      audio.play().catch(() => {
        toast({
          title: "Could not play audio",
          description: "Check your connection and try again.",
          variant: "error",
        });
        setPlayingAyah(null);
      });

      audio.onended = () => setPlayingAyah(null);
    },
    [playingAyah, toast]
  );

  const handleJumpToAyah = useCallback(() => {
    const num = parseInt(jumpInput, 10);
    if (isNaN(num) || num < 1 || num > surah.numberOfAyahs) {
      toast({
        title: "Invalid ayah",
        description: `Enter a number between 1 and ${surah.numberOfAyahs}.`,
        variant: "error",
      });
      return;
    }
    document
      .getElementById(`ayah-${num}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    setJumpInput("");
  }, [jumpInput, surah.numberOfAyahs, toast]);

  const handleNoteSave = useCallback((note: TadabburNote) => {
    setNotesByAyah((prev) => ({ ...prev, [note.ayah_num]: note }));
    setEditorAyah(null);
  }, []);

  const prevSurah = surah.number > 1 ? surah.number - 1 : null;
  const nextSurah = surah.number < 114 ? surah.number + 1 : null;

  return (
    <div className="pb-28 lg:pb-8">
      {/* Header */}
      <header className="text-center space-y-4 px-4 py-8 sm:py-10 border-b border-cream-dark bg-gradient-to-b from-cream/80 to-white">
        <p className="text-xs font-semibold uppercase tracking-widest text-gold">
          Surah {surah.number}
        </p>
        <h1 className="font-quran text-4xl sm:text-5xl text-navy leading-tight" dir="rtl" lang="ar">
          {surah.name}
        </h1>
        <div>
          <p className="text-lg font-semibold text-navy">{surah.englishName}</p>
          <p className="text-sm text-navy-light mt-0.5">{surah.englishNameTranslation}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="navy">{surah.numberOfAyahs} Ayahs</Badge>
          <Badge variant="gold">{surah.revelationType}</Badge>
          <Badge variant="default">{juzRange}</Badge>
        </div>

        <Link
          href={`/verse/${surah.number}/${firstUnread}`}
          className="inline-flex items-center gap-2 rounded-xl bg-navy px-6 py-3 text-sm font-semibold text-cream hover:bg-navy-light transition-colors mt-2"
        >
          <BookOpen className="h-4 w-4" />
          Start reading
          {readAyahs.length > 0 && firstUnread > 1 && (
            <span className="text-cream/70">· Ayah {firstUnread}</span>
          )}
        </Link>
      </header>

      <SurahDisplayOptions prefs={prefs} onChange={updatePrefs} />

      {/* Bismillah — all surahs except At-Tawbah (9) */}
      {surah.number !== 9 && (
        <div
          className="arabic-quran-large py-6 border-b border-gold/30 mb-2 mx-4 sm:mx-6"
          dir="rtl"
          lang="ar"
        >
          {BISMILLAH_AR}
        </div>
      )}

      {/* Ayah list */}
      <div>
        {surah.ayahs.map((ayah, index) => (
          <AyahRow
            key={ayah.numberInSurah}
            ayah={ayah}
            surahNum={surah.number}
            index={index}
            isBookmarked={bookmarked.has(ayah.numberInSurah)}
            note={notesByAyah[ayah.numberInSurah]}
            isPlaying={playingAyah === ayah.numberInSurah}
            displayPrefs={prefs}
            onBookmarkToggle={() => handleBookmarkToggle(ayah.numberInSurah)}
            onPlayAudio={() => handlePlayAudio(ayah)}
            onOpenEditor={() => setEditorAyah(ayah.numberInSurah)}
            bookmarkLoading={bookmarkLoadingAyah === ayah.numberInSurah}
          />
        ))}
      </div>

      {/* Floating action bar */}
      <div className="fixed bottom-0 inset-x-0 z-40 border-t border-cream-dark bg-white/95 backdrop-blur-md shadow-[0_-4px_24px_rgba(27,42,74,0.08)] lg:static lg:mt-8 lg:rounded-2xl lg:border lg:shadow-sm">
        <div className="mx-auto max-w-3xl flex flex-wrap items-center gap-3 px-4 py-3">
          {prevSurah ? (
            <Link
              href={`/surah/${prevSurah}`}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-navy hover:bg-cream-dark transition-colors"
            >
              <ChevronLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Previous</span>
            </Link>
          ) : (
            <span className="w-20" />
          )}

          <div className="flex-1 flex items-center gap-2 min-w-[140px]">
            <input
              type="number"
              min={1}
              max={surah.numberOfAyahs}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleJumpToAyah()}
              placeholder="Jump to Ayah"
              className="flex-1 rounded-lg border border-cream-dark bg-cream/30 px-3 py-2 text-sm text-navy placeholder:text-navy-light/50 focus:outline-none focus:ring-2 focus:ring-gold/50"
            />
            <button
              type="button"
              onClick={handleJumpToAyah}
              className="rounded-lg bg-gold/20 px-3 py-2 text-sm font-medium text-navy hover:bg-gold/30 transition-colors shrink-0"
            >
              Go
            </button>
          </div>

          {nextSurah ? (
            <Link
              href={`/surah/${nextSurah}`}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-navy hover:bg-cream-dark transition-colors"
            >
              <span className="hidden sm:inline">Next</span>
              <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <span className="w-20" />
          )}
        </div>
      </div>

      {/* Tadabbur editor slide-up */}
      {mounted &&
        editorAyah !== null &&
        editorAyahData &&
        createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 backdrop-blur-sm"
              onClick={() => setEditorAyah(null)}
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
                    Tadabbur — {surah.number}:{editorAyah}
                  </p>
                  <button
                    type="button"
                    onClick={() => setEditorAyah(null)}
                    className="p-2 rounded-lg text-navy-light hover:bg-cream-dark transition-colors"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-4">
                  <TadabburEditor
                    surahNum={surah.number}
                    ayahNum={editorAyah}
                    ayahTranslation={editorAyahData.translation}
                    ayahUrduTranslation={editorAyahData.urdu_translation}
                    existingNote={notesByAyah[editorAyah]}
                    onSave={handleNoteSave}
                    onClose={() => setEditorAyah(null)}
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
