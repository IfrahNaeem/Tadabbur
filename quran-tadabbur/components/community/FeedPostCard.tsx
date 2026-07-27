"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { Heart, BookOpen } from "lucide-react";
import { motion } from "framer-motion";
import type { CommunityFeedPost, TadabburTag } from "@/types";
import { getAyah } from "@/lib/alquran";
import {
  extractArabicSnippet,
  formatVerseReference,
  isCommunityTag,
  REFLECTION_PREVIEW_MAX,
  TAG_BADGE_CLASS,
  TAG_LABELS,
} from "@/lib/community";
import ReflectionContent from "@/components/journal/ReflectionContent";
import { postLanguage } from "@/lib/reflectionLanguages";
import type { LanguageFilter } from "@/lib/reflectionLanguages";
import { cn } from "@/lib/utils";
import Card from "@/components/ui/Card";

interface FeedPostCardProps {
  post: CommunityFeedPost;
  surahName: string;
  isNew?: boolean;
  languageFilter?: LanguageFilter;
  onToggleHeart: (postId: string) => void;
  heartLoading?: boolean;
}

export default function FeedPostCard({
  post,
  surahName,
  isNew = false,
  languageFilter = "all",
  onToggleHeart,
  heartLoading = false,
}: FeedPostCardProps) {
  const isHearted = post.hearted ?? false;
  const [expanded, setExpanded] = useState(false);
  const [arabicSnippet, setArabicSnippet] = useState<string | null>(null);

  const tag = isCommunityTag(post.tag) ? post.tag : ("lesson" as TadabburTag);
  const verseRef = formatVerseReference(surahName, post.surah_num, post.ayah_num);
  const lang = postLanguage(post);
  const english = post.content_preview.trim();
  const urdu = post.urdu_content?.trim() ?? "";
  const combinedLen = english.length + urdu.length;
  const isTruncated = !expanded && combinedLen > REFLECTION_PREVIEW_MAX;

  const fetchTranslation = async (
    text: string,
    from: "urdu" | "english",
    to: "urdu" | "english"
  ) => {
    const res = await fetch("/api/claude/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, from, to }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Translation failed");
    return data.translation as string;
  };

  useEffect(() => {
    let cancelled = false;

    getAyah(post.surah_num, post.ayah_num)
      .then((ayah) => {
        if (!cancelled) {
          setArabicSnippet(extractArabicSnippet(ayah.arabic));
        }
      })
      .catch(() => {
        if (!cancelled) setArabicSnippet(null);
      });

    return () => {
      cancelled = true;
    };
  }, [post.surah_num, post.ayah_num]);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <Card
        variant="elevated"
        className={cn(
          "space-y-4 relative overflow-hidden",
          isNew && "ring-2 ring-gold/40"
        )}
      >
        {isNew && (
          <span className="absolute top-0 right-0 rounded-bl-lg bg-gold px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-navy-dark">
            New reflection
          </span>
        )}

        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="text-sm font-semibold text-navy">{verseRef}</p>
            {arabicSnippet ? (
              <p
                className="font-arabic text-lg text-gold-dark mt-1 leading-loose"
                dir="rtl"
                lang="ar"
              >
                {arabicSnippet}
                <span className="text-navy-light/50 mx-1">…</span>
              </p>
            ) : (
              <div className="h-7 w-32 rounded bg-cream-dark/60 animate-pulse mt-1" />
            )}
          </div>
          <span
            className={cn(
              "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium shrink-0",
              TAG_BADGE_CLASS[tag]
            )}
          >
            {TAG_LABELS[tag]}
          </span>
        </div>

        <div>
          <ReflectionContent
            language={lang}
            english={english}
            urdu={urdu}
            viewFilter={languageFilter}
            expanded={expanded}
            maxPreview={REFLECTION_PREVIEW_MAX}
            onTranslate={fetchTranslation}
          />
          {isTruncated && (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="mt-2 text-sm font-medium text-gold-dark hover:text-gold transition-colors"
            >
              {expanded ? "Show less" : "Read more"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-cream-dark">
          <time className="text-xs text-navy-light">
            {formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}
          </time>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={heartLoading}
              onClick={() => onToggleHeart(post.id)}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors",
                isHearted
                  ? "bg-rose-100 text-rose-600 hover:bg-rose-200"
                  : "bg-cream-dark text-navy-light hover:bg-gold/20 hover:text-gold-dark"
              )}
              aria-pressed={isHearted}
              aria-label={isHearted ? "Remove heart" : "Heart this reflection"}
            >
              <Heart className={cn("h-4 w-4", isHearted && "fill-current")} />
              {post.hearts_count}
            </button>

            <Link
              href={`/verse/${post.surah_num}/${post.ayah_num}`}
              className="inline-flex items-center justify-center rounded-lg font-medium transition-colors px-3 py-1.5 text-sm bg-navy text-cream hover:bg-navy-light"
            >
              <BookOpen className="h-3.5 w-3.5 mr-1.5" />
              Read this verse
            </Link>
          </div>
        </div>
      </Card>
    </motion.div>
  );
}
