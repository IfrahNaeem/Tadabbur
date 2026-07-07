import { redirect } from "next/navigation";
import AdhkarView from "@/components/adhkar/AdhkarView";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/queries";
import {
  computeMonthlyConsistency,
  ensureAdhkarStreaks,
  getAdhkarCompletion,
  getAdhkarHistoryMonth,
  getTodaysDuasWithProgress,
} from "@/lib/supabase/duaQueries";

export const dynamic = "force-dynamic";

export default async function AdhkarPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login?next=/adhkar");
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const [morningDuas, eveningDuas, completion, streaks, history] = await Promise.all([
    getTodaysDuasWithProgress(supabase, user.id, "morning"),
    getTodaysDuasWithProgress(supabase, user.id, "evening"),
    getAdhkarCompletion(supabase, user.id),
    ensureAdhkarStreaks(supabase, user.id),
    getAdhkarHistoryMonth(supabase, user.id, year, month),
  ]);

  const consistencyPct = computeMonthlyConsistency(history, year, month);

  return (
    <AdhkarView
      userId={user.id}
      initialMorning={morningDuas}
      initialEvening={eveningDuas}
      initialCompletion={completion}
      initialStreaks={streaks}
      initialHistory={history}
      consistencyPct={consistencyPct}
    />
  );
}
