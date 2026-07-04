import { redirect } from "next/navigation";
import JournalView from "@/components/journal/JournalView";
import { getAllSurahs } from "@/lib/alquran";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getUserProfile } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function JournalPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login?next=/journal");
  }

  const { data: notes, error } = await supabase
    .from("tadabbur_notes")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (process.env.NODE_ENV === "development") {
    console.log("Notes fetched:", notes, "Error:", error);
  }

  const [surahs, profile] = await Promise.all([
    getAllSurahs(),
    getUserProfile(supabase, user.id),
  ]);

  const surahNames = Object.fromEntries(
    surahs.map((surah) => [
      surah.number,
      {
        english: surah.englishName,
        arabic: surah.name,
        ayahCount: surah.numberOfAyahs,
      },
    ])
  );

  const uniqueSurahs = new Set((notes ?? []).map((n) => n.surah_num)).size;
  const claudeInsightCount = (notes ?? []).filter((n) => n.claude_response?.trim()).length;

  return (
    <JournalView
      userId={user.id}
      initialNotes={notes ?? []}
      fetchError={error?.message ?? null}
      surahNames={surahNames}
      surahs={surahs}
      streak={profile.streak ?? 0}
      uniqueSurahCount={uniqueSurahs}
      claudeInsightCount={claudeInsightCount}
    />
  );
}
