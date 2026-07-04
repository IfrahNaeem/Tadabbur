import { redirect } from "next/navigation";
import TasbeehView from "@/components/tasbeeh/TasbeehView";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/queries";
import {
  computeTasbeehStreak,
  ensureCounterTasbeeh,
  ensureDailyTasbeeh,
  getCustomTasbeeh,
  getTasbeehHistoryMonth,
  getTasbeehLogsLast7Days,
} from "@/lib/supabase/tasbeehQueries";

export const dynamic = "force-dynamic";

export default async function TasbeehPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login?next=/tasbeeh");
  }

  const [dailyTasbeeh, counterRows, customRows, weeklyLogs, history] = await Promise.all([
    ensureDailyTasbeeh(supabase, user.id),
    ensureCounterTasbeeh(supabase, user.id),
    getCustomTasbeeh(supabase, user.id),
    getTasbeehLogsLast7Days(supabase, user.id),
    getTasbeehHistoryMonth(supabase, user.id),
  ]);

  const streak = computeTasbeehStreak(history);

  return (
    <TasbeehView
      userId={user.id}
      initialDailyTasbeeh={dailyTasbeeh}
      initialCounterRows={counterRows}
      initialCustomRows={customRows}
      weeklyLogs={weeklyLogs}
      history={history}
      streak={streak}
    />
  );
}
