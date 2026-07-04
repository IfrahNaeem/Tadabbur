"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Loader2, Sparkles, Globe } from "lucide-react";
import type { ReflectionLanguage, TadabburNote, TadabburTag } from "@/types";
import { cn } from "@/lib/utils";
import { useToast } from "@/components/ui/Toaster";
import TranslationText from "@/components/quran/TranslationText";
import UrduKeyboardHint from "@/components/journal/UrduKeyboardHint";
import { usePreferredLanguage } from "@/hooks/usePreferredLanguage";
import {
  WRITING_LANGUAGE_OPTIONS,
  WRITING_LANGUAGE_STORAGE_KEY,
} from "@/lib/reflectionLanguages";
import { getCurrentUser, saveTadabburReflection } from "@/lib/supabase";

const TAGS: { value: TadabburTag; label: string }[] = [
  { value: "lesson", label: "Lesson" },
  { value: "question", label: "Question" },
  { value: "action", label: "Action" },
  { value: "gratitude", label: "Gratitude" },
  { value: "dua", label: "Dua" },
];

type DraftData = {
  writingLanguage: ReflectionLanguage;
  englishContent: string;
  urduContent: string;
  tag: TadabburTag;
  isShared: boolean;
};

function draftKey(surahNum: number, ayahNum: number) {
  return `tadabbur-draft-${surahNum}-${ayahNum}`;
}

function wordCount(text: string) {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

function initLanguage(existingNote?: TadabburNote): ReflectionLanguage {
  if (existingNote?.language === "urdu" || existingNote?.language === "both") {
    return existingNote.language;
  }
  if (typeof window !== "undefined") {
    const saved = localStorage.getItem(WRITING_LANGUAGE_STORAGE_KEY);
    if (saved === "urdu" || saved === "both" || saved === "english") return saved;
  }
  return "english";
}

function initEnglish(existingNote?: TadabburNote): string {
  if (!existingNote) return "";
  if (existingNote.language === "urdu") return "";
  return existingNote.content ?? "";
}

function initUrdu(existingNote?: TadabburNote): string {
  if (!existingNote) return "";
  if (existingNote.language === "english") return existingNote.urdu_content ?? "";
  return existingNote.urdu_content ?? existingNote.content ?? "";
}

export interface TadabburEditorProps {
  surahNum: number;
  ayahNum: number;
  ayahTranslation: string;
  ayahUrduTranslation?: string;
  existingNote?: TadabburNote;
  onSave: (note: TadabburNote) => void;
  onClose: () => void;
}

export default function TadabburEditor({
  surahNum,
  ayahNum,
  ayahTranslation,
  ayahUrduTranslation = "",
  existingNote,
  onSave,
  onClose,
}: TadabburEditorProps) {
  const { toast } = useToast();
  const { language: preferredLanguage } = usePreferredLanguage();
  const englishRef = useRef<HTMLTextAreaElement>(null);
  const urduRef = useRef<HTMLTextAreaElement>(null);

  const [writingLanguage, setWritingLanguage] = useState<ReflectionLanguage>(() =>
    initLanguage(existingNote)
  );
  const [englishContent, setEnglishContent] = useState(() => initEnglish(existingNote));
  const [urduContent, setUrduContent] = useState(() => initUrdu(existingNote));
  const [tag, setTag] = useState<TadabburTag>(existingNote?.tag ?? "lesson");
  const [isShared, setIsShared] = useState(existingNote?.is_shared ?? false);
  const [claudeResponse, setClaudeResponse] = useState(
    existingNote?.claude_response ?? ""
  );

  const [saving, setSaving] = useState(false);
  const [claudeLoading, setClaudeLoading] = useState(false);
  const [claudeError, setClaudeError] = useState<string | null>(null);

  const primaryContent =
    writingLanguage === "urdu" ? urduContent : englishContent;

  const adjustHeight = useCallback((el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.max(160, el.scrollHeight)}px`;
  }, []);

  useEffect(() => {
    adjustHeight(englishRef.current);
    adjustHeight(urduRef.current);
  }, [englishContent, urduContent, writingLanguage, adjustHeight]);

  useEffect(() => {
    if (existingNote) return;
    try {
      const raw = localStorage.getItem(draftKey(surahNum, ayahNum));
      if (!raw) return;
      const draft = JSON.parse(raw) as DraftData;
      if (draft.writingLanguage) setWritingLanguage(draft.writingLanguage);
      if (draft.englishContent) setEnglishContent(draft.englishContent);
      if (draft.urduContent) setUrduContent(draft.urduContent);
      if (draft.tag) setTag(draft.tag);
      if (typeof draft.isShared === "boolean") setIsShared(draft.isShared);
    } catch {
      /* ignore */
    }
  }, [surahNum, ayahNum, existingNote]);

  useEffect(() => {
    const interval = setInterval(() => {
      if (!englishContent.trim() && !urduContent.trim()) return;
      const draft: DraftData = {
        writingLanguage,
        englishContent,
        urduContent,
        tag,
        isShared,
      };
      localStorage.setItem(draftKey(surahNum, ayahNum), JSON.stringify(draft));
    }, 10_000);
    return () => clearInterval(interval);
  }, [writingLanguage, englishContent, urduContent, tag, isShared, surahNum, ayahNum]);

  const handleLanguageChange = (lang: ReflectionLanguage) => {
    setWritingLanguage(lang);
    localStorage.setItem(WRITING_LANGUAGE_STORAGE_KEY, lang);
  };

  const handleGetInsight = useCallback(async () => {
    const noteForClaude =
      writingLanguage === "both"
        ? [englishContent.trim(), urduContent.trim()].filter(Boolean).join("\n\n")
        : primaryContent.trim();

    if (!noteForClaude) {
      toast({
        title: "Write something first",
        description: "Add a reflection before requesting Claude's insight.",
        variant: "error",
      });
      return;
    }

    setClaudeLoading(true);
    setClaudeError(null);
    setClaudeResponse("");

    try {
      const res = await fetch("/api/verse/tadabbur/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          surahNum,
          ayahNum,
          translation: ayahTranslation,
          userNote: noteForClaude,
          noteLanguage: writingLanguage,
        }),
      });

      if (!res.ok) {
        let message = "Failed to get Claude's insight";
        try {
          const data = await res.json();
          message = data.error ?? message;
        } catch {
          const text = await res.text().catch(() => "");
          if (text) message = text;
        }
        throw new Error(message);
      }

      if (!res.body) throw new Error("Failed to get Claude's insight");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setClaudeResponse(accumulated);
      }
    } catch (err) {
      setClaudeError(
        err instanceof Error ? err.message : "Claude is unavailable right now"
      );
    } finally {
      setClaudeLoading(false);
    }
  }, [
    writingLanguage,
    englishContent,
    urduContent,
    primaryContent,
    surahNum,
    ayahNum,
    ayahTranslation,
    toast,
  ]);

  const handleSave = useCallback(async () => {
    const hasEnglish = englishContent.trim().length > 0;
    const hasUrdu = urduContent.trim().length > 0;

    if (writingLanguage === "english" && !hasEnglish) {
      toast({ title: "Reflection is empty", description: "Write something before saving.", variant: "error" });
      return;
    }
    if (writingLanguage === "urdu" && !hasUrdu) {
      toast({ title: "Reflection is empty", description: "Write something before saving.", variant: "error" });
      return;
    }
    if (writingLanguage === "both" && (!hasEnglish || !hasUrdu)) {
      toast({
        title: "Both languages required",
        description: "Write your reflection in both English and Urdu.",
        variant: "error",
      });
      return;
    }

    setSaving(true);
    try {
      const user = await getCurrentUser();
      if (!user) {
        toast({
          title: "Sign in required",
          description: "Please sign in to save your reflection.",
          variant: "error",
        });
        return;
      }

      const content =
        writingLanguage === "urdu" ? urduContent.trim() : englishContent.trim();
      const urduStored =
        writingLanguage === "urdu"
          ? urduContent.trim()
          : writingLanguage === "both"
            ? urduContent.trim()
            : null;

      const isUpdate = Boolean(existingNote?.id);
      const wasShared = existingNote?.is_shared ?? false;

      const note = await saveTadabburReflection({
        userId: user.id,
        surahNum,
        ayahNum,
        content,
        urduContent: urduStored,
        language: writingLanguage,
        tag,
        isShared,
        claudeResponse: claudeResponse.trim() || null,
        noteId: existingNote?.id,
        wasShared,
      });

      localStorage.removeItem(draftKey(surahNum, ayahNum));

      toast({
        title: isUpdate ? "Reflection updated ✓" : "Reflection saved",
        variant: "success",
      });

      if (isShared && !wasShared) {
        toast({
          title: "Shared with the Ummah anonymously 🌙",
          description: "Your name will never be shown.",
          variant: "success",
        });
      }

      onSave(note);
      onClose();
    } catch (err) {
      toast({
        title: "Could not save",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }, [
    writingLanguage,
    englishContent,
    urduContent,
    tag,
    isShared,
    claudeResponse,
    existingNote,
    surahNum,
    ayahNum,
    toast,
    onSave,
    onClose,
  ]);

  const claudeInUrdu = writingLanguage === "urdu" || writingLanguage === "both";

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-navy p-4 text-cream shadow-md">
        <p className="text-xs font-semibold uppercase tracking-wider text-gold mb-2">
          Surah {surahNum} · Ayah {ayahNum}
        </p>
        <TranslationText
          language={preferredLanguage}
          english={ayahTranslation}
          urdu={ayahUrduTranslation}
          onNavy
        />
      </div>

      <div className="space-y-4">
        <div className="rounded-xl border border-cream-dark bg-white p-4 space-y-3">
          <p className="text-sm font-semibold text-navy">Write your reflection in:</p>
          <div className="flex flex-wrap gap-2">
            {WRITING_LANGUAGE_OPTIONS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => handleLanguageChange(id)}
                className={cn(
                  "rounded-full px-4 py-2 text-sm font-medium transition-colors",
                  writingLanguage === id
                    ? "bg-gold text-navy-dark"
                    : "bg-cream-dark text-navy hover:bg-gold/20",
                  id === "urdu" && "font-urdu"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {!existingNote && !primaryContent.trim() && (
          <div className="flex items-center gap-2 text-navy-light text-sm">
            <Sparkles className="h-4 w-4 shrink-0 opacity-60" />
            <span>Start your first reflection on this verse.</span>
          </div>
        )}

        {(writingLanguage === "english" || writingLanguage === "both") && (
          <div className="relative">
            <textarea
              ref={englishRef}
              value={englishContent}
              onChange={(e) => setEnglishContent(e.target.value)}
              placeholder="What does this verse mean to you today?"
              dir="ltr"
              className={cn(
                "w-full min-h-[160px] rounded-xl border border-cream-dark bg-white",
                "p-4 pb-8 text-navy leading-relaxed resize-none font-sans",
                "placeholder:text-navy-light/50",
                "focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/50"
              )}
            />
            <span className="absolute bottom-3 right-4 text-xs text-navy-light">
              {wordCount(englishContent)} words
            </span>
          </div>
        )}

        {(writingLanguage === "urdu" || writingLanguage === "both") && (
          <div className="relative">
            <textarea
              ref={urduRef}
              value={urduContent}
              onChange={(e) => setUrduContent(e.target.value)}
              placeholder="یہ آیت آج آپ کے لیے کیا معنی رکھتی ہے؟"
              dir="rtl"
              lang="ur"
              className={cn(
                "w-full min-h-[160px] rounded-xl border border-cream-dark bg-white",
                "p-4 pb-8 text-navy resize-none font-urdu text-[20px] leading-[2.5] text-right",
                "placeholder:text-navy-light/50",
                "focus:outline-none focus:ring-2 focus:ring-gold/50 focus:border-gold/50"
              )}
            />
            <span className="absolute bottom-3 left-4 text-xs text-navy-light font-sans">
              {wordCount(urduContent)} words
            </span>
          </div>
        )}

        {writingLanguage === "urdu" && (
          <>
            <p className="text-xs text-navy-light font-urdu text-right" dir="rtl">
              💡 آپ اردو کیبورڈ استعمال کریں
            </p>
            <UrduKeyboardHint />
          </>
        )}

        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-navy-light mb-2">
            Tag your reflection
          </p>
          <div className="flex flex-wrap gap-2">
            {TAGS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTag(value)}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                  tag === value
                    ? "bg-gold text-navy-dark"
                    : "bg-cream-dark text-navy hover:bg-gold/20"
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-cream-dark bg-white p-4 space-y-3">
          <p className="text-sm font-semibold text-navy flex items-center gap-2">
            <Globe className="h-4 w-4 text-gold" />
            Share with the Ummah?
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setIsShared(false)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 border-2",
                !isShared
                  ? "bg-gold text-navy border-gold shadow-sm"
                  : "bg-cream text-navy border-cream-dark hover:border-gold/40"
              )}
            >
              Keep Private
            </button>
            <button
              type="button"
              onClick={() => setIsShared(true)}
              className={cn(
                "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200 border-2",
                isShared
                  ? "bg-gold text-navy border-gold shadow-sm"
                  : "bg-cream text-navy border-cream-dark hover:border-gold/40"
              )}
            >
              Share Anonymously
            </button>
          </div>
          <p className="text-xs text-navy-light leading-relaxed">
            Your name will never be shown. Only your reflection is shared.
          </p>
        </div>

        {(claudeLoading || claudeResponse || claudeError) && (
          <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark mb-2 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              Claude&apos;s insight
            </p>

            {claudeLoading && !claudeResponse && (
              <div className="space-y-2">
                <div className="h-3 w-full rounded bg-navy/10 animate-pulse" />
                <div className="h-3 w-4/5 rounded bg-navy/10 animate-pulse" />
                <div className="flex items-center gap-2 pt-1 text-navy-light">
                  <Loader2 className="h-4 w-4 animate-spin text-gold" />
                  <span className="text-xs">Claude is reflecting with you...</span>
                </div>
              </div>
            )}

            {claudeError && <p className="text-sm text-red-600">{claudeError}</p>}

            {claudeResponse && (
              <p
                className={cn(
                  "text-sm text-navy leading-relaxed whitespace-pre-wrap",
                  claudeInUrdu && "font-urdu text-right text-[18px] leading-[2.2]"
                )}
                dir={claudeInUrdu ? "rtl" : "ltr"}
              >
                {claudeResponse}
                {claudeLoading && (
                  <span className="inline-block w-1.5 h-4 ml-0.5 bg-gold animate-pulse align-middle" />
                )}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="space-y-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-cream hover:bg-navy-light transition-colors disabled:opacity-50"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {existingNote ? "Update reflection" : "Save reflection"}
        </button>

        <button
          type="button"
          onClick={handleGetInsight}
          disabled={claudeLoading}
          className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-gold bg-gold/10 px-4 py-3 text-sm font-semibold text-navy hover:bg-gold/20 transition-colors disabled:opacity-50"
        >
          {claudeLoading ? (
            <Loader2 className="h-4 w-4 animate-spin text-gold-dark" />
          ) : (
            <Sparkles className="h-4 w-4 text-gold-dark" />
          )}
          Get Claude&apos;s insight
        </button>
      </div>
    </div>
  );
}
