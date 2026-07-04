import { redirect } from "next/navigation";
import ProgressStats from "@/components/progress/ProgressStats";
import QuranMap from "@/components/progress/QuranMap";
import StreakCalendar from "@/components/progress/StreakCalendar";
import WeeklyReportCard from "@/components/progress/WeeklyReportCard";
import ReadingPlanCard from "@/components/progress/ReadingPlanCard";
import { getAllSurahs } from "@/lib/alquran";
import {
  buildActivityCalendar,
  buildSurahMapCells,
  computeStreakStats,
  countFullyReadSurahs,
  getReadingPlanStatus,
} from "@/lib/progress";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getCurrentUser,
  getLatestWeeklyReport,
  getSurahReadProgress,
  getSurahTadabburProgress,
  getTadabburNoteCount,
  getUserActivityTimestamps,
  getUserProfile,
  getVerseReadCount,
} from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function ProgressPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login");
  }

  const [
    profile,
    surahs,
    readProgress,
    tadabburProgress,
    versesRead,
    tadabburCount,
    activity,
    latestReport,
  ] = await Promise.all([
    getUserProfile(supabase, user.id),
    getAllSurahs(),
    getSurahReadProgress(supabase, user.id),
    getSurahTadabburProgress(supabase, user.id),
    getVerseReadCount(supabase, user.id),
    getTadabburNoteCount(supabase, user.id),
    getUserActivityTimestamps(supabase, user.id),
    getLatestWeeklyReport(supabase, user.id),
  ]);

  const mapCells = buildSurahMapCells(surahs, readProgress, tadabburProgress);
  const surahsCompleted = countFullyReadSurahs(surahs, readProgress);

  const activeDateKeys = Array.from(
    new Set([
      ...activity.readDates.map((d) => d.slice(0, 10)),
      ...activity.tadabburDates.map((d) => d.slice(0, 10)),
    ])
  );

  const streakStats = computeStreakStats(activeDateKeys);
  const calendarDays = buildActivityCalendar(
    activity.readDates,
    activity.tadabburDates,
    90
  );

  const planStatus = getReadingPlanStatus(
    versesRead,
    profile.reading_plan,
    profile.daily_goal,
    new Date(profile.created_at)
  );

  const currentStreak = Math.max(profile.streak, streakStats.current);

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <header className="space-y-1">
        <h1 className="text-3xl font-bold text-navy">Your Quran journey</h1>
        <p className="text-navy-light">
          Watch your path through all 114 Surahs come alive
        </p>
      </header>

      <ProgressStats
        versesRead={versesRead}
        tadabburCount={tadabburCount}
        currentStreak={currentStreak}
        longestStreak={streakStats.longest}
        surahsCompleted={surahsCompleted}
      />

      <QuranMap cells={mapCells} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <StreakCalendar
          days={calendarDays}
          currentStreak={currentStreak}
          longestStreak={streakStats.longest}
        />
        <WeeklyReportCard latestReport={latestReport} />
      </div>

      <ReadingPlanCard
        userId={user.id}
        readingPlan={profile.reading_plan}
        dailyGoal={profile.daily_goal}
        versesRead={versesRead}
        planStatus={planStatus}
      />
    </div>
  );
}
