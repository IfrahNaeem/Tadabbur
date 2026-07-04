import { redirect } from "next/navigation";
import SurahBrowse from "@/components/surah/SurahBrowse";
import { getAllSurahs } from "@/lib/alquran";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getSurahReadProgress } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function SurahBrowsePage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login");
  }

  const [surahs, progress] = await Promise.all([
    getAllSurahs(),
    getSurahReadProgress(supabase, user.id),
  ]);

  return <SurahBrowse surahs={surahs} progress={progress} />;
}
