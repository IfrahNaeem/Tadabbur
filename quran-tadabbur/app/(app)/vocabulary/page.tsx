import { redirect } from "next/navigation";
import VocabularyGrid from "@/components/vocabulary/VocabularyGrid";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function VocabularyPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login?next=/vocabulary");

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <header>
        <h1 className="text-2xl font-bold text-navy">My Vocabulary</h1>
        <p className="text-sm text-navy-light mt-1">
          Words you saved while studying the Quran. Use flashcard mode to review.
        </p>
      </header>
      <VocabularyGrid />
    </div>
  );
}
