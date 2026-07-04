"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  BookMarked,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Bookmark,
} from "lucide-react";
import { createBrowserSupabaseClient, getBookmarks, getProgress } from "@/lib/supabase";
import { getAyah } from "@/lib/alquran";
import type { Bookmark as BookmarkType, User } from "@/types";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";

import { LAST_READ_KEY, TOTAL_QURAN_VERSES, getVerseOfDay } from "@/lib/dashboard";

interface SidebarProps {
  userId: string;
  profile: User | null;
}

export default function Sidebar({ userId, profile }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [verseOfDay, setVerseOfDay] = useState<{
    surah: number;
    ayah: number;
    text: string;
    translation: string;
  } | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkType[]>([]);
  const [versesRead, setVersesRead] = useState(0);
  const [lastRead, setLastRead] = useState<{ surah: number; ayah: number } | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem(LAST_READ_KEY);
    if (stored) {
      try {
        setLastRead(JSON.parse(stored));
      } catch {
        /* ignore */
      }
    }
  }, []);

  useEffect(() => {
    const { surah, ayah } = getVerseOfDay();
    getAyah(surah, ayah)
      .then((v) =>
        setVerseOfDay({
          surah,
          ayah,
          text: v.text,
          translation: v.translation,
        })
      )
      .catch(() => null);
  }, []);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    getBookmarks(userId, supabase)
      .then((data) => setBookmarks(data.slice(0, 3)))
      .catch(() => setBookmarks([]));

    getProgress(userId, supabase)
      .then((data) => setVersesRead(data.total_verses_read))
      .catch(() => setVersesRead(0));
  }, [userId]);

  const progressPct = Math.min(
    100,
    Math.round((versesRead / TOTAL_QURAN_VERSES) * 100)
  );

  if (collapsed) {
    return (
      <aside className="hidden lg:flex flex-col items-center w-14 shrink-0 border-r border-cream-dark bg-white min-h-[calc(100vh-4rem)] pt-4">
        <button
          onClick={() => setCollapsed(false)}
          className="p-2 rounded-lg text-navy-light hover:bg-cream hover:text-navy transition-colors"
          aria-label="Expand sidebar"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
        <Link
          href={lastRead ? `/verse/${lastRead.surah}/${lastRead.ayah}` : "/surah/1"}
          className="mt-4 p-2 rounded-lg text-gold hover:bg-gold/10 transition-colors"
          title="Continue reading"
        >
          <BookMarked className="h-5 w-5" />
        </Link>
      </aside>
    );
  }

  return (
    <aside className="hidden lg:flex w-72 shrink-0 flex-col border-r border-cream-dark bg-white min-h-[calc(100vh-4rem)] overflow-y-auto">
      {/* Collapse toggle */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-cream-dark">
        <span className="text-xs font-semibold uppercase tracking-wider text-navy-light">
          Your Journey
        </span>
        <button
          onClick={() => setCollapsed(true)}
          className="p-1.5 rounded-lg text-navy-light hover:bg-cream hover:text-navy transition-colors"
          aria-label="Collapse sidebar"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
      </div>

      <div className="p-4 space-y-5">
        {/* Verse of the day */}
        <Card variant="elevated" className="p-4 space-y-3 bg-gradient-to-br from-navy to-navy-light border-0">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-gold" />
            <span className="text-xs font-semibold uppercase tracking-wide text-gold-light">
              Verse of the Day
            </span>
          </div>
          {verseOfDay ? (
            <>
              <Badge variant="gold">{verseOfDay.surah}:{verseOfDay.ayah}</Badge>
              <p
                className="font-arabic text-lg leading-loose text-cream text-right"
                dir="rtl"
                lang="ar"
              >
                {verseOfDay.text}
              </p>
              <p className="text-xs text-cream/80 leading-relaxed line-clamp-3">
                {verseOfDay.translation}
              </p>
              <Link
                href={`/verse/${verseOfDay.surah}/${verseOfDay.ayah}`}
                className="inline-block text-xs font-medium text-gold hover:text-gold-light transition-colors"
              >
                Reflect on this verse →
              </Link>
            </>
          ) : (
            <p className="text-xs text-cream/60">Loading verse...</p>
          )}
        </Card>

        {/* Reading progress */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-navy">Reading Progress</span>
            <span className="text-xs text-navy-light">{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-cream-dark overflow-hidden">
            <div
              className="h-full bg-gold rounded-full transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="text-xs text-navy-light">
            {versesRead.toLocaleString()} of {TOTAL_QURAN_VERSES.toLocaleString()} verses
          </p>
          {profile && (
            <p className="text-xs text-navy-light flex items-center gap-1">
              🔥 {profile.streak} day streak
            </p>
          )}
        </div>

        {/* Last read */}
        {lastRead && (
          <Link
            href={`/verse/${lastRead.surah}/${lastRead.ayah}`}
            className="flex items-center gap-3 p-3 rounded-xl bg-cream hover:bg-cream-dark transition-colors group"
          >
            <div className="p-2 rounded-lg bg-navy/10 group-hover:bg-navy/15 transition-colors">
              <BookMarked className="h-4 w-4 text-navy" />
            </div>
            <div>
              <p className="text-xs text-navy-light">Continue reading</p>
              <p className="text-sm font-medium text-navy">
                Surah {lastRead.surah}, Ayah {lastRead.ayah}
              </p>
            </div>
          </Link>
        )}

        {/* Recent bookmarks */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Bookmark className="h-4 w-4 text-gold" />
            <span className="text-sm font-medium text-navy">Recent Bookmarks</span>
          </div>
          {bookmarks.length === 0 ? (
            <p className="text-xs text-navy-light px-1">No bookmarks yet</p>
          ) : (
            <ul className="space-y-1">
              {bookmarks.map((bm) => (
                <li key={bm.id}>
                  <Link
                    href={`/verse/${bm.surah_num}/${bm.ayah_num}`}
                    className="block px-3 py-2 rounded-lg text-sm text-navy-light hover:bg-cream hover:text-navy transition-colors"
                  >
                    <span className="font-medium text-gold">
                      {bm.surah_num}:{bm.ayah_num}
                    </span>
                    {bm.note && (
                      <span className="block text-xs truncate mt-0.5">{bm.note}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </aside>
  );
}

