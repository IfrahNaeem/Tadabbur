"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Globe,
  Lock,
  MoreVertical,
  Sparkles,
} from "lucide-react";
import { format } from "date-fns";
import type { TadabburNote } from "@/types";
import { getAyah } from "@/lib/alquran";
import Badge from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import Card from "@/components/ui/Card";
import ReflectionContent from "@/components/journal/ReflectionContent";
import type { SurahNameInfo } from "@/lib/journalExport";
import { languageBadge, noteLanguage } from "@/lib/reflectionLanguages";
import { cn } from "@/lib/utils";

const PREVIEW_LEN = 150;

export type JournalEntryCardProps = {
  note: TadabburNote;
  surahInfo?: SurahNameInfo;
  onEdit: (note: TadabburNote) => void;
  onToggleShare: (note: TadabburNote) => Promise<void>;
  onDelete: (note: TadabburNote) => Promise<void>;
};

export default function JournalEntryCard({
  note,
  surahInfo,
  onEdit,
  onToggleShare,
  onDelete,
}: JournalEntryCardProps) {
  const [arabic, setArabic] = useState("");
  const [translation, setTranslation] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [claudeOpen, setClaudeOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const surahLabel = surahInfo?.english ?? `Surah ${note.surah_num}`;
  const lang = noteLanguage(note);
  const badge = languageBadge(lang);
  const english =
    note.language === "urdu" ? "" : note.content;
  const urdu =
    note.language === "english"
      ? note.urdu_content
      : note.urdu_content ?? (note.language === "urdu" ? note.content : null);
  const previewSource = english || urdu || note.content;
  const isLong = previewSource.length > PREVIEW_LEN;

  useEffect(() => {
    let cancelled = false;
    getAyah(note.surah_num, note.ayah_num)
      .then((ayah) => {
        if (!cancelled) {
          setArabic(ayah.text);
          setTranslation(ayah.translation);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [note.surah_num, note.ayah_num]);

  const handleToggleShare = async () => {
    setBusy(true);
    try {
      await onToggleShare(note);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await onDelete(note);
      setDeleteOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Card
        variant="elevated"
        className={cn(
          "overflow-hidden",
          note.is_shared && "ring-1 ring-emerald-400/40"
        )}
      >
        <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-2">
          <div>
            <p className="text-sm font-semibold text-gold">
              🕌 {surahLabel} · Ayah {note.ayah_num}
            </p>
            <time className="text-xs text-navy-light">
              {format(new Date(note.created_at), "MMM d, yyyy")}
            </time>
          </div>
          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button
                type="button"
                disabled={busy}
                className="p-1.5 rounded-lg text-navy-light hover:bg-cream hover:text-navy"
                aria-label="Entry options"
              >
                <MoreVertical className="h-4 w-4" />
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content
                align="end"
                sideOffset={6}
                className="z-50 min-w-[200px] rounded-xl border border-cream-dark bg-white p-1.5 shadow-lg"
              >
                <DropdownMenu.Item
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy outline-none hover:bg-cream"
                  onSelect={() => onEdit(note)}
                >
                  ✏️ Edit reflection
                </DropdownMenu.Item>
                <DropdownMenu.Item
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-navy outline-none hover:bg-cream"
                  onSelect={() => void handleToggleShare()}
                >
                  🔁 {note.is_shared ? "Unshare" : "Share anonymously"}
                </DropdownMenu.Item>
                <DropdownMenu.Separator className="my-1 h-px bg-cream-dark" />
                <DropdownMenu.Item
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 outline-none hover:bg-red-50"
                  onSelect={() => setDeleteOpen(true)}
                >
                  🗑️ Delete reflection
                </DropdownMenu.Item>
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>

        {(arabic || translation) && (
          <div className="mx-5 mb-3 rounded-lg bg-navy/5 px-4 py-3 space-y-2 border border-cream-dark">
            {arabic && (
              <p
                className="font-arabic text-base text-navy text-right leading-[2] line-clamp-2"
                dir="rtl"
                lang="ar"
              >
                {arabic}
              </p>
            )}
            {translation && (
              <p className="text-xs text-navy-light leading-relaxed line-clamp-2">
                {translation}
              </p>
            )}
          </div>
        )}

        <div className="px-5 pb-3">
          <ReflectionContent
            language={lang}
            english={english}
            urdu={urdu}
            expanded={expanded || !isLong}
            maxPreview={PREVIEW_LEN}
          />
          {isLong && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-1 text-xs font-medium text-gold-dark hover:underline"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        <div className="px-5 pb-3 flex flex-wrap gap-2">
          <Badge variant="gold">{note.tag}</Badge>
          <Badge variant="default" className="bg-cream-dark text-navy border-cream-dark">
            {badge.emoji} {badge.label}
          </Badge>
          {note.is_shared ? (
            <Badge variant="default" className="bg-emerald-50 text-emerald-700 border-emerald-200">
              <Globe className="h-3 w-3 mr-1 inline" />
              Shared
            </Badge>
          ) : (
            <Badge variant="default">
              <Lock className="h-3 w-3 mr-1 inline" />
              Private
            </Badge>
          )}
        </div>

        <div className="px-5 pb-4 flex flex-wrap gap-2 border-t border-cream-dark pt-3">
          {note.claude_response && (
            <button
              type="button"
              onClick={() => setClaudeOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark hover:text-gold"
            >
              <Sparkles className="h-3.5 w-3.5" />
              View Claude&apos;s insight
              {claudeOpen ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>
          )}
          <Link
            href={`/verse/${note.surah_num}/${note.ayah_num}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-navy hover:text-gold-dark ml-auto"
          >
            Read verse
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {claudeOpen && note.claude_response && (
          <div className="mx-5 mb-4 rounded-lg border border-gold/30 bg-gold/5 p-3">
            <p
              className={cn(
                "text-xs text-navy leading-relaxed whitespace-pre-wrap",
                (lang === "urdu" || lang === "both") &&
                  "font-urdu text-right text-[16px] leading-[2]"
              )}
              dir={lang === "urdu" || lang === "both" ? "rtl" : "ltr"}
            >
              {note.claude_response}
            </p>
          </div>
        )}
      </Card>

      <Modal open={deleteOpen} onOpenChange={setDeleteOpen} title="Delete reflection">
        <p className="text-sm text-navy-light mb-6">
          Are you sure you want to delete this reflection? This cannot be undone.
        </p>
        <div className="flex gap-3 justify-end">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            className="bg-red-600 hover:bg-red-700"
            onClick={() => void handleDelete()}
            disabled={busy}
          >
            Delete
          </Button>
        </div>
      </Modal>
    </>
  );
}
