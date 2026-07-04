import { notFound } from "next/navigation";
import SurahReader from "@/components/surah/SurahReader";
import { getSurah } from "@/lib/alquran";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getCurrentUser,
  getNotesBySurah,
  getBookmarksBySurah,
  getReadAyahsBySurah,
} from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

interface SurahPageProps {
  params: { number: string };
}

export default async function SurahPage({ params }: SurahPageProps) {
  const number = parseInt(params.number, 10);
  if (isNaN(number) || number < 1 || number > 114) notFound();

  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  const surah = await getSurah(number).catch(() => null);
  if (!surah) notFound();

  let notes: Awaited<ReturnType<typeof getNotesBySurah>> = [];
  let bookmarks: Awaited<ReturnType<typeof getBookmarksBySurah>> = [];
  let readAyahs: number[] = [];

  if (user) {
    [notes, bookmarks, readAyahs] = await Promise.all([
      getNotesBySurah(supabase, user.id, number),
      getBookmarksBySurah(supabase, user.id, number),
      getReadAyahsBySurah(supabase, user.id, number),
    ]);
  }

  return (
    <div className="mx-auto max-w-3xl -mx-4 sm:mx-auto">
      <SurahReader
        surah={surah}
        initialNotes={notes}
        bookmarkedAyahs={bookmarks.map((b) => b.ayah_num)}
        readAyahs={readAyahs}
      />
    </div>
  );
}
