"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import VerseReader, { type VerseReaderHandle } from "@/components/quran/VerseReader";
import TadabburEditor from "@/components/journal/TadabburEditor";
import LastReadTracker from "@/components/layout/LastReadTracker";
import Button from "@/components/ui/Button";
import { ChevronLeft, X } from "lucide-react";
import { getCurrentUser, markVerseRead } from "@/lib/supabase";
import type { TadabburNote } from "@/types";
import type { VerseCoords } from "@/lib/verseNavigation";

interface VersePageClientProps {
  surahNum: number;
  ayahNum: number;
  surahEnglishName: string;
  prevVerse: VerseCoords | null;
  nextVerse: VerseCoords | null;
  initialBookmarked: boolean;
  initialNotes: TadabburNote[];
  initialTranslation: string;
}

export default function VersePageClient({
  surahNum,
  ayahNum,
  surahEnglishName,
  prevVerse,
  nextVerse,
  initialBookmarked,
  initialNotes,
  initialTranslation,
}: VersePageClientProps) {
  const router = useRouter();
  const readerRef = useRef<VerseReaderHandle>(null);

  const [tadabburOpen, setTadabburOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<TadabburNote | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navigate = useCallback(
    (coords: VerseCoords) => {
      router.push(`/verse/${coords.surah}/${coords.ayah}`, { scroll: false });
    },
    [router]
  );

  const openNewReflection = useCallback(() => {
    setEditingNote(null);
    setTadabburOpen(true);
  }, []);

  const openEditReflection = useCallback((note: TadabburNote) => {
    setEditingNote(note);
    setTadabburOpen(true);
  }, []);

  const handleNoteSave = () => {
    setEditingNote(null);
    setTadabburOpen(false);
    router.refresh();
  };

  useEffect(() => {
    const timer = window.setTimeout(async () => {
      try {
        const user = await getCurrentUser();
        if (user) {
          await markVerseRead(user.id, surahNum, ayahNum);
        }
      } catch {
        /* non-blocking */
      }
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [surahNum, ayahNum]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.isContentEditable
      ) {
        return;
      }

      switch (e.key) {
        case "ArrowLeft":
          e.preventDefault();
          if (prevVerse) navigate(prevVerse);
          break;
        case "ArrowRight":
          e.preventDefault();
          if (nextVerse) navigate(nextVerse);
          break;
        case "b":
        case "B":
          e.preventDefault();
          readerRef.current?.toggleBookmark();
          break;
        case "t":
        case "T":
          e.preventDefault();
          openNewReflection();
          break;
        case " ":
          e.preventDefault();
          readerRef.current?.toggleAudio();
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [navigate, prevVerse, nextVerse, openNewReflection]);

  return (
    <div className="space-y-4">
      <LastReadTracker surah={surahNum} ayah={ayahNum} />

      <div className="flex items-center justify-between gap-4">
        <Link href={`/surah/${surahNum}`}>
          <Button variant="ghost" size="sm">
            <ChevronLeft className="h-4 w-4 mr-1" />
            Back to {surahEnglishName}
          </Button>
        </Link>
        <p className="hidden sm:block text-xs text-navy-light">
          ← → navigate · B bookmark · T tadabbur · Space audio
        </p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={`${surahNum}-${ayahNum}`}
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -12 }}
          transition={{ duration: 0.2, ease: "easeOut" }}
        >
          <VerseReader
            ref={readerRef}
            surahNum={surahNum}
            ayahNum={ayahNum}
            initialBookmarked={initialBookmarked}
            initialNotes={initialNotes}
            onPrevious={() => prevVerse && navigate(prevVerse)}
            onNext={() => nextVerse && navigate(nextVerse)}
            onTadabbur={openNewReflection}
            onEditNote={openEditReflection}
            canGoPrevious={prevVerse !== null}
            canGoNext={nextVerse !== null}
          />
        </motion.div>
      </AnimatePresence>

      {mounted &&
        tadabburOpen &&
        createPortal(
          <AnimatePresence>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-end justify-center bg-navy/40 backdrop-blur-sm"
              onClick={() => setTadabburOpen(false)}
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
                    {editingNote ? "Edit reflection" : "Tadabbur"} — {surahNum}:{ayahNum}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingNote(null);
                      setTadabburOpen(false);
                    }}
                    className="p-2 rounded-lg text-navy-light hover:bg-cream-dark"
                    aria-label="Close"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <div className="p-4">
                  <TadabburEditor
                    key={editingNote?.id ?? "new"}
                    surahNum={surahNum}
                    ayahNum={ayahNum}
                    ayahTranslation={initialTranslation}
                    existingNote={editingNote ?? undefined}
                    onSave={handleNoteSave}
                    onClose={() => {
                      setEditingNote(null);
                      setTadabburOpen(false);
                    }}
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
