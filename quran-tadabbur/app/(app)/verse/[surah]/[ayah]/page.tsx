import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getAyah, getAllSurahs, getSurah } from "@/lib/alquran";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getCurrentUser,
  getNotesByVerse,
  isBookmarked,
} from "@/lib/supabase/queries";
import { getAdjacentVerses } from "@/lib/verseNavigation";
import VersePageClient from "@/components/quran/VersePageClient";

export const dynamic = "force-dynamic";

interface VersePageProps {
  params: { surah: string; ayah: string };
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

export async function generateMetadata({
  params,
}: VersePageProps): Promise<Metadata> {
  const surahNum = parseInt(params.surah, 10);
  const ayahNum = parseInt(params.ayah, 10);

  if (isNaN(surahNum) || isNaN(ayahNum)) {
    return { title: "Verse — Tadabbur" };
  }

  const surahs = await getAllSurahs().catch(() => []);
  const surah = surahs.find((s) => s.number === surahNum);
  const title = surah
    ? `Surah ${surah.englishName} Ayah ${ayahNum} — Tadabbur`
    : `Surah ${surahNum} Ayah ${ayahNum} — Tadabbur`;

  const ogPath = `/verse/${surahNum}/${ayahNum}/opengraph-image`;

  return {
    title,
    description: `Read and reflect on Surah ${surah?.englishName ?? surahNum}, Ayah ${ayahNum} with Tadabbur.`,
    openGraph: {
      title,
      description: "Deep Quran reflection — Arabic, translation, and tadabbur.",
      url: `${APP_URL}/verse/${surahNum}/${ayahNum}`,
      images: [{ url: ogPath, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      images: [ogPath],
    },
  };
}

export default async function VersePage({ params }: VersePageProps) {
  const surahNum = parseInt(params.surah, 10);
  const ayahNum = parseInt(params.ayah, 10);

  if (isNaN(surahNum) || isNaN(ayahNum) || surahNum < 1 || surahNum > 114) {
    notFound();
  }

  const [surah, ayah, allSurahs] = await Promise.all([
    getSurah(surahNum).catch(() => null),
    getAyah(surahNum, ayahNum).catch(() => null),
    getAllSurahs().catch(() => []),
  ]);

  if (!surah || !ayah || ayahNum < 1 || ayahNum > surah.numberOfAyahs) {
    notFound();
  }

  const { prev, next } = getAdjacentVerses(surahNum, ayahNum, surah, allSurahs);

  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  let initialBookmarked = false;
  let initialNotes: Awaited<ReturnType<typeof getNotesByVerse>> = [];

  if (user) {
    [initialBookmarked, initialNotes] = await Promise.all([
      isBookmarked(supabase, user.id, surahNum, ayahNum),
      getNotesByVerse(supabase, user.id, surahNum, ayahNum),
    ]);
  }

  return (
    <VersePageClient
      key={`${surahNum}-${ayahNum}`}
      surahNum={surahNum}
      ayahNum={ayahNum}
      surahEnglishName={surah.englishName}
      prevVerse={prev}
      nextVerse={next}
      initialBookmarked={initialBookmarked}
      initialNotes={initialNotes}
      initialTranslation={ayah.translation}
    />
  );
}
