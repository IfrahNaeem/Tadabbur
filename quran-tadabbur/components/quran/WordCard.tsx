"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  X,
  BookOpen,
  BookmarkPlus,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Loader2,
  Volume2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toaster";
import { getWordDataInstant, type WordInstantData } from "@/lib/alquran";
import { createBrowserSupabaseClient, getCurrentUser, saveVocabulary, isWordSaved } from "@/lib/supabase";
import { type WordMeaningsData, isFallbackWordMeanings } from "@/lib/wordMeanings";
import { readWordCacheLocal, wordCacheKey, writeWordCacheLocal } from "@/lib/wordCache";

const LOADING_MESSAGES = [
  "Looking up this word...",
  "Searching classical Arabic sources...",
  "Finding root letters...",
  "Preparing meanings in English and Urdu...",
  "Almost ready...",
];

export interface WordCardProps {
  word: string;
  position: number;
  surahNum: number;
  ayahNum: number;
  onClose: () => void;
  verseContext?: string;
  onLookupWord?: (word: string) => void;
}

function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-navy/10", className)} />;
}

function SectionSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-2">
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} className={cn("h-4", i === rows - 1 ? "w-3/4" : "w-full")} />
      ))}
    </div>
  );
}

function RevealSection({
  index,
  title,
  icon,
  children,
  loading,
}: {
  index: number;
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: loading ? 0 : index * 0.06, duration: 0.35 }}
      className="mb-6"
    >
      <h3 className="text-sm font-semibold text-navy mb-3 flex items-center gap-2">
        {icon ?? title}
      </h3>
      {loading ? <SectionSkeleton /> : children}
    </motion.section>
  );
}

function MeaningPill({
  text,
  primary,
  index,
  rtl,
}: {
  text: string;
  primary?: boolean;
  index: number;
  rtl?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm",
        primary
          ? "bg-gold text-navy font-semibold"
          : "bg-cream text-navy border border-navy/15"
      )}
      dir={rtl ? "rtl" : "ltr"}
    >
      <span className={cn("text-xs opacity-70", primary && "text-navy/70")}>
        {rtl ? toUrduNumeral(index + 1) : index + 1}.
      </span>
      {text}
      {primary && (
        <span className="text-[10px] uppercase tracking-wide bg-navy/10 rounded px-1.5 py-0.5 ml-1">
          Primary
        </span>
      )}
    </span>
  );
}

function toUrduNumeral(n: number): string {
  const map: Record<string, string> = {
    "0": "٠", "1": "١", "2": "٢", "3": "٣", "4": "٤",
    "5": "٥", "6": "٦", "7": "٧", "8": "٨", "9": "٩",
  };
  return String(n).replace(/[0-9]/g, (d) => map[d] ?? d);
}

function mergeDisplayData(
  meanings: WordMeaningsData,
  instant: WordInstantData | null
): WordMeaningsData {
    const root =
      meanings.root_letters && meanings.root_letters !== "—"
        ? meanings.root_letters
        : instant?.root ?? meanings.root_letters;
    const role =
      meanings.grammatical_info.role &&
      meanings.grammatical_info.role !== "—" &&
      meanings.grammatical_info.role !== "Unknown"
        ? meanings.grammatical_info.role
        : instant?.role ?? meanings.grammatical_info.role;
    return {
      ...meanings,
      transliteration: meanings.transliteration || instant?.transliteration || "",
      root_letters: root,
      grammatical_info: {
        ...meanings.grammatical_info,
        role,
      },
    };
}

function Accordion({
  title,
  icon,
  children,
  defaultOpen = false,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-navy/10 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between px-4 py-3 bg-cream/50 text-sm font-semibold text-navy hover:bg-cream transition-colors"
      >
        <span>
          {icon} {title}
        </span>
        {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="px-4 py-3 text-sm text-navy leading-relaxed bg-white">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function WordCard({
  word,
  position,
  surahNum,
  ayahNum,
  onClose,
  verseContext = "",
  onLookupWord,
}: WordCardProps) {
  const { toast } = useToast();

  const [mounted, setMounted] = useState(false);
  const [instantData, setInstantData] = useState<WordInstantData | null>(null);
  const [meanings, setMeanings] = useState<WordMeaningsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState(LOADING_MESSAGES[0]);
  const [error, setError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const transliterationHintRef = useRef("");

  const display = useMemo(
    () => (meanings ? mergeDisplayData(meanings, instantData) : null),
    [meanings, instantData]
  );

  const hasFullMeanings = meanings !== null;
  const statsLoading = !instantData && loading && !hasFullMeanings;

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (!loading) return;
    let index = 0;
    setLoadingMessage(LOADING_MESSAGES[0]);
    const interval = window.setInterval(() => {
      index = (index + 1) % LOADING_MESSAGES.length;
      setLoadingMessage(LOADING_MESSAGES[index]);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [loading]);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const params = new URLSearchParams({
          surahNum: String(surahNum),
          ayahNum: String(ayahNum),
          position: String(position),
          word,
        });
        const res = await fetch(`/api/verse/word/instant?${params.toString()}`);
        if (res.ok) {
          const json = (await res.json()) as { data?: WordInstantData };
          if (!cancelled && json.data) {
            setInstantData(json.data);
            return;
          }
        }
      } catch {
        // fall through to client fetch
      }

      const instant = await getWordDataInstant(surahNum, ayahNum, position, word);
      if (!cancelled && instant) setInstantData(instant);
    })();

    return () => {
      cancelled = true;
    };
  }, [word, surahNum, ayahNum, position]);

  useEffect(() => {
    if (instantData?.transliteration) {
      transliterationHintRef.current = instantData.transliteration;
    }
  }, [instantData?.transliteration]);

  const retryWordAnalysis = useCallback(() => {
    localStorage.removeItem(wordCacheKey(word, surahNum, ayahNum));
    setError(null);
    setMeanings(null);
    setRefreshToken((t) => t + 1);
  }, [word, surahNum, ayahNum]);

  useEffect(() => {
    let cancelled = false;
    const cacheKey = wordCacheKey(word, surahNum, ayahNum);
    const forceRefresh = refreshToken > 0;

    const loadWordData = async () => {
      setMeanings(null);
      setLoading(true);
      setError(null);

      if (!forceRefresh) {
        const localCached = readWordCacheLocal(cacheKey);
        if (localCached && !isFallbackWordMeanings(localCached) && !cancelled) {
          setMeanings(localCached);
          setLoading(false);
          return;
        }

        try {
          const supabase = createBrowserSupabaseClient();
          const { data: row } = await supabase
            .from("word_meanings")
            .select("meanings_json")
            .eq("word", word)
            .eq("surah_num", surahNum)
            .eq("ayah_num", ayahNum)
            .maybeSingle();

          const remoteCached = row?.meanings_json as WordMeaningsData | undefined;
          if (remoteCached && !isFallbackWordMeanings(remoteCached) && !cancelled) {
            setMeanings(remoteCached);
            writeWordCacheLocal(cacheKey, remoteCached);
            setLoading(false);
            return;
          }
        } catch {
          // continue to Claude
        }
      } else {
        try {
          const supabase = createBrowserSupabaseClient();
          await supabase
            .from("word_meanings")
            .delete()
            .eq("word", word)
            .eq("surah_num", surahNum)
            .eq("ayah_num", ayahNum);
        } catch {
          // best effort
        }
      }

      if (cancelled) return;

      try {
        const res = await fetch("/api/verse/word/meanings", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            word,
            surahNum,
            ayahNum,
            context: verseContext,
            transliteration: transliterationHintRef.current,
            skipCache: forceRefresh,
          }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(
            typeof data.error === "string" ? data.error : "Failed to load word meanings"
          );
        }

        const data = (await res.json()) as { meanings: WordMeaningsData };
        if (cancelled) return;

        if (isFallbackWordMeanings(data.meanings)) {
          setError("Analysis could not be completed. Please try again.");
          return;
        }

        setMeanings(data.meanings);
        writeWordCacheLocal(cacheKey, data.meanings);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error && err.message.includes("Failed to fetch")
              ? "Network error. Please check connection."
              : err instanceof Error
                ? err.message
                : "Network error. Please check connection."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void loadWordData();
    return () => {
      cancelled = true;
    };
  }, [word, surahNum, ayahNum, verseContext, position, refreshToken]);

  useEffect(() => {
    getCurrentUser()
      .then((user) => {
        if (!user) return;
        return isWordSaved(user.id, word, surahNum, ayahNum, position);
      })
      .then((result) => {
        if (typeof result === "boolean") setSaved(result);
      })
      .catch(() => {});
  }, [word, surahNum, ayahNum, position]);

  const transliteration = display?.transliteration ?? "";
  const rootLetters =
    display?.root_letters && display.root_letters !== "—"
      ? display.root_letters
      : instantData?.root || "—";
  const role =
    display?.grammatical_info?.role &&
    display.grammatical_info.role !== "—" &&
    display.grammatical_info.role !== "Unknown"
      ? display.grammatical_info.role
      : instantData?.role ?? "—";
  const frequency = display?.frequency_in_quran ?? 0;
  const frequencyLabel =
    frequency > 0
      ? `${frequency}×`
      : instantData?.wordPosition
        ? `#${instantData.wordPosition}`
        : "—";
  const urduMeanings = display?.all_urdu_meanings ?? [];

  const otherOccurrences = useMemo(
    () =>
      (display?.other_surahs_with_word ?? []).filter(
        (ref) => !(ref.surah === surahNum && ref.ayah === ayahNum)
      ).slice(0, 3),
    [display, surahNum, ayahNum]
  );

  const handleSaveVocabulary = useCallback(async () => {
    setSaving(true);
    try {
      const user = await getCurrentUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to save words to your vocabulary.",
          variant: "error",
        });
        return;
      }

      await saveVocabulary({
        userId: user.id,
        word,
        surahNum,
        ayahNum,
        position,
        transliteration,
        rootLetters: display?.root_letters,
        meaning: display?.all_english_meanings?.[0],
        urduMeaning: display?.all_urdu_meanings?.[0],
      });

      setSaved(true);
      toast({ title: "Saved to vocabulary", description: word });
    } catch (err) {
      toast({
        title: "Could not save",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }, [word, surahNum, ayahNum, position, transliteration, display, toast]);

  const handlePronounce = useCallback(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      toast({ title: "Audio unavailable", description: "Your browser does not support speech." });
      return;
    }
    setSpeaking(true);
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "ar-SA";
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [word, toast]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-navy/40 backdrop-blur-sm p-0 md:p-4"
        onClick={onClose}
        aria-modal="true"
        role="dialog"
      >
        <motion.div
          initial={{ y: "100%", opacity: 0.8 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", damping: 28, stiffness: 320 }}
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "relative w-full bg-white shadow-2xl overflow-hidden",
            "rounded-t-2xl md:rounded-2xl md:max-w-xl",
            "max-h-[92vh] flex flex-col"
          )}
        >
          <div className="md:hidden flex justify-center pt-3 pb-1 shrink-0">
            <div className="h-1 w-10 rounded-full bg-navy/15" />
          </div>

          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 z-10 p-2 rounded-full text-navy-light hover:text-navy hover:bg-navy/5 transition-colors"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="overflow-y-auto flex-1 px-6 pb-6 pt-2 md:pt-6">
            {/* SECTION 1 — Header */}
            <header className="text-center mb-5 pr-8">
              <p className="font-arabic text-[36px] text-navy leading-tight" dir="rtl" lang="ar">
                {word}
              </p>
              {statsLoading ? (
                <Skeleton className="h-4 w-36 mx-auto mt-2" />
              ) : (
                <p className="text-sm text-navy-light italic mt-1">{transliteration || "—"}</p>
              )}
              {!statsLoading && rootLetters !== "—" && (
                <span className="inline-block mt-2 rounded-full bg-gold/20 text-gold-dark text-xs font-semibold px-3 py-1">
                  Root: {rootLetters}
                </span>
              )}
            </header>

            {/* SECTION 2 — Quick stats */}
            <div className="flex gap-2 mb-6">
              {[
                { label: "Root", value: rootLetters },
                { label: "Role", value: role },
                { label: "Frequency", value: frequencyLabel },
              ].map(({ label, value }) => (
                <div
                  key={label}
                  className="flex-1 rounded-xl border border-navy/10 bg-cream/50 p-3 text-center min-w-0"
                >
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-navy-light mb-1">
                    {label}
                  </p>
                  {statsLoading ? (
                    <Skeleton className="h-5 w-full" />
                  ) : (
                    <p className="text-sm font-medium text-navy truncate" dir="auto">
                      {value}
                    </p>
                  )}
                </div>
              ))}
            </div>

            {error && (
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center mb-4">
                <p className="text-amber-700 text-sm mb-2">{error}</p>
                <button
                  type="button"
                  onClick={retryWordAnalysis}
                  className="bg-navy text-white text-xs px-4 py-2 rounded-full hover:bg-navy-light transition-colors"
                >
                  Try again
                </button>
              </div>
            )}

            {loading && !hasFullMeanings && (
              <div className="flex flex-col items-center py-8 gap-4 mb-4">
                <div className="w-12 h-12 rounded-full border-4 border-gold/20 border-t-gold animate-spin" />
                <p className="font-arabic text-3xl text-navy" dir="rtl" lang="ar">
                  {word}
                </p>
                <p className="text-sm text-navy-light/70 text-center px-4">{loadingMessage}</p>
              </div>
            )}

            {hasFullMeanings && (
              <>
            {/* SECTION 3 — English meanings */}
            <RevealSection index={0} title="English Meanings" loading={false}>
              <div className="flex flex-wrap gap-2">
                {(display?.all_english_meanings ?? []).map((m, i) => (
                  <MeaningPill key={`${m}-${i}`} text={m} primary={i === 0} index={i} />
                ))}
                {!display?.all_english_meanings?.length && (
                  <p className="text-sm text-navy-light">No meanings available.</p>
                )}
              </div>
            </RevealSection>

            {/* SECTION 4 — Urdu meanings */}
            <RevealSection index={1} title="اردو معانی" loading={false}>
              {urduMeanings.length > 0 ? (
                <div className="text-right space-y-1" dir="rtl">
                  {urduMeanings.map((meaning, index) => (
                    <div key={`${meaning}-${index}`} className="urdu-nastaliq py-1 text-lg">
                      {toUrduNumeral(index + 1)}. {meaning}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-navy-light/60 text-sm text-center py-2" dir="rtl">
                  اردو معانی دستیاب نہیں
                </p>
              )}
            </RevealSection>

            {/* SECTION 5 — Grammar */}
            <RevealSection index={2} title="Grammar 📖" loading={false}>
              <div className="rounded-xl overflow-hidden border border-navy/10">
                <table className="w-full text-sm">
                  <tbody>
                    {[
                      ["Role", display?.grammatical_info?.role],
                      ["Form", display?.grammatical_info?.form],
                      ["Case", display?.grammatical_info?.case],
                      ["Pattern", display?.grammatical_info?.pattern],
                      ["Verb Form", display?.grammatical_info?.verb_form],
                    ].map(([label, value], i) => (
                      <tr
                        key={label}
                        className={cn(i % 2 === 0 ? "bg-cream/40" : "bg-white")}
                      >
                        <td className="px-4 py-2.5 font-semibold text-navy w-1/3">{label}</td>
                        <td className="px-4 py-2.5 text-navy-light" dir="auto">
                          {value || "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {display?.root_meaning && (
                <p className="text-xs text-navy-light mt-2 italic">
                  Root meaning: {display.root_meaning}
                </p>
              )}
            </RevealSection>

            {/* SECTION 6 — Quran occurrences */}
            {hasFullMeanings && (frequency > 0 || otherOccurrences.length > 0) && (
            <RevealSection
              index={3}
              title={`Appears ${frequency || "—"} times in the Quran`}
              loading={false}
            >
              <div className="space-y-2">
                {otherOccurrences.map((ref) => (
                  <Link
                    key={`${ref.surah}-${ref.ayah}`}
                    href={`/verse/${ref.surah}/${ref.ayah}`}
                    onClick={onClose}
                    className="block rounded-xl border border-navy/10 bg-cream/30 p-3 hover:ring-2 hover:ring-gold/40 transition-all"
                  >
                    <p className="text-xs font-semibold text-gold-dark mb-1">
                      Surah {ref.surah}:{ref.ayah}
                    </p>
                    <p className="text-sm text-navy-light">{ref.context}</p>
                    <p className="text-xs text-gold mt-1">Read verse →</p>
                  </Link>
                ))}
                {!otherOccurrences.length && (
                  <p className="text-sm text-navy-light">No other occurrences listed.</p>
                )}
              </div>
            </RevealSection>
            )}

            {/* SECTION 7 — Dictionary */}
            {hasFullMeanings && display?.lanes_lexicon_meaning && (
            <RevealSection index={4} title="Dictionary Meanings" loading={false}>
              <div className="space-y-2">
                <Accordion title="Lane's Arabic Lexicon" icon="📚">
                  {display.lanes_lexicon_meaning}
                </Accordion>
              </div>
            </RevealSection>
            )}

            {/* SECTION 8 — Linguistic miracle */}
            {(display?.why_this_word_here) && (
            <RevealSection index={5} title="Linguistic Miracle ✨" loading={false}>
              <div className="rounded-xl border-l-4 border-gold bg-gold/5 p-4">
                <p className="text-sm text-navy leading-relaxed">
                  {display?.why_this_word_here || "—"}
                </p>
              </div>
            </RevealSection>
            )}

            {/* SECTION 9 — Word family */}
            {(display?.word_family?.length ?? 0) > 0 && (
            <RevealSection index={6} title="Word Family" loading={false}>
              <div className="flex flex-wrap gap-2">
                {(display?.word_family ?? []).map((entry) => (
                  <button
                    key={entry.word}
                    type="button"
                    onClick={() => onLookupWord?.(entry.word)}
                    className="inline-flex flex-col items-center rounded-xl border border-navy/10 bg-cream/50 px-3 py-2 hover:ring-2 hover:ring-gold/40 transition-all min-w-[80px]"
                  >
                    <span className="font-arabic text-lg text-navy" dir="rtl">
                      {entry.word}
                    </span>
                    <span className="text-[10px] text-navy-light mt-0.5">{entry.meaning}</span>
                  </button>
                ))}
                {!display?.word_family?.length && (
                  <p className="text-sm text-navy-light">No related words listed.</p>
                )}
              </div>
            </RevealSection>
            )}

            {/* Tafsir */}
            {display?.tafsir_note && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.42 }}
                className="mb-6"
              >
                <div className="rounded-xl bg-cream/50 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-light mb-1 flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" /> Classical Tafsir
                  </p>
                  <p className="text-sm text-navy leading-relaxed">{display.tafsir_note}</p>
                </div>
              </motion.div>
            )}
              </>
            )}

            {/* SECTION 10 — Actions */}
            <div className="flex gap-3 sticky bottom-0 bg-white pt-2 pb-1 border-t border-navy/5 -mx-6 px-6">
              <button
                type="button"
                onClick={handleSaveVocabulary}
                disabled={saving || saved || loading || !display}
                className={cn(
                  "flex-1 flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold transition-colors",
                  saved
                    ? "bg-navy/5 text-navy-light cursor-default"
                    : "bg-navy text-cream hover:bg-navy-light"
                )}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : saved ? (
                  <BookmarkCheck className="h-4 w-4 text-gold" />
                ) : (
                  <BookmarkPlus className="h-4 w-4 text-gold" />
                )}
                {saved ? "Saved" : "Save to vocabulary"}
              </button>
              <button
                type="button"
                onClick={handlePronounce}
                disabled={speaking}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-gold/60 px-4 py-3 text-sm font-semibold text-navy hover:bg-gold/10 transition-colors"
              >
                {speaking ? (
                  <Loader2 className="h-4 w-4 animate-spin text-gold" />
                ) : (
                  <Volume2 className="h-4 w-4 text-gold-dark" />
                )}
                Hear pronunciation
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.body
  );
}
