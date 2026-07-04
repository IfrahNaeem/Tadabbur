import type { TypedSupabaseClient } from "./browser";
import { SupabaseAppError } from "./queries";
import type { VerseTasbeeh } from "@/types";

export async function getVerseTasbeehForVerse(
  supabase: TypedSupabaseClient,
  surahNum: number,
  ayahNum: number
): Promise<VerseTasbeeh | null> {
  const { data, error } = await supabase
    .from("verse_tasbeeh")
    .select("*")
    .eq("surah_num", surahNum)
    .eq("ayah_num", ayahNum)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new SupabaseAppError(error.message, error.code);
  return data;
}
