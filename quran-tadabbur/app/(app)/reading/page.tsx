import { redirect } from "next/navigation";
import ReadingView from "@/components/reading/ReadingView";
import { getAllSurahs } from "@/lib/alquran";
import { todayDateString } from "@/lib/reading";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/queries";
import {
  ensureReadingProgress,
  getAllReadingLogs,
  getDailySurahTrackerForDate,
  getDailySurahTrackerRange,
  getMonthReadingLogs,
  getRecentReadingLogs,
  getSurahStreaks,
  getTodayReadingLogs,
} from "@/lib/supabase/readingQueries";

export const dynamic = "force-dynamic";

export default async function ReadingPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login?next=/reading");
  }

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;
  const today = todayDateString(now);

  const monthStart = `${year}-${String(month).padStart(2, "0")}-01`;
  const monthEnd = today;

  const [
    surahs,
    progress,
    todayLogs,
    recentLogs,
    allLogs,
    monthLogs,
    streaks,
    todayTracker,
    monthTracker,
  ] = await Promise.all([
    getAllSurahs(),
    ensureReadingProgress(supabase, user.id),
    getTodayReadingLogs(supabase, user.id, today),
    getRecentReadingLogs(supabase, user.id, 30),
    getAllReadingLogs(supabase, user.id),
    getMonthReadingLogs(supabase, user.id, year, month),
    getSurahStreaks(supabase, user.id),
    getDailySurahTrackerForDate(supabase, user.id, today),
    getDailySurahTrackerRange(supabase, user.id, monthStart, monthEnd),
  ]);

  return (
    <ReadingView
      userId={user.id}
      surahs={surahs}
      initialProgress={progress}
      initialTodayLogs={todayLogs}
      initialRecentLogs={recentLogs}
      initialAllLogs={allLogs}
      initialMonthLogs={monthLogs}
      initialStreaks={streaks}
      initialTodayTracker={todayTracker}
      initialMonthTracker={monthTracker}
    />
  );
}
