import { redirect } from "next/navigation";
import { Suspense } from "react";
import WelcomeHeader from "@/components/dashboard/WelcomeHeader";
import DailyVerseCard from "@/components/dashboard/DailyVerseCard";
import DailyAdhkarWidget from "@/components/dashboard/DailyAdhkarWidget";
import DailyIbadahWidget from "@/components/dashboard/DailyIbadahWidget";
import DailyWirdWidget from "@/components/dashboard/DailyWirdWidget";
import ReadingPlanProgress from "@/components/dashboard/ReadingPlanProgress";
import RecentActivity from "@/components/dashboard/RecentActivity";
import {
  WelcomeHeaderSkeleton,
  DailyVerseSkeleton,
  DailyIbadahSkeleton,
  DailyAdhkarSkeleton,
  DailyWirdSkeleton,
  ReadingPlanSkeleton,
  RecentActivitySkeleton,
} from "@/components/dashboard/DashboardSkeletons";
import {
  buildSurahCompletionMap,
  formatEnglishDate,
  formatHijriDate,
  getReadingPlanTarget,
  getTimeGreeting,
  getVerseOfDay,
} from "@/lib/dashboard";
import { getAyah, getSurah } from "@/lib/alquran";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getCurrentUser,
  getUserProfile,
  getRecentNotes,
  getLastReadVerse,
  hasReflectedOnVerseToday,
  getSurahActivity,
  getVerseReadCount,
} from "@/lib/supabase/queries";
import { ensureDailyTasbeeh } from "@/lib/supabase/tasbeehQueries";
import { getAdhkarSummary } from "@/lib/supabase/duaQueries";
import { ensureTodayPrayers, getPrayerHistory30Days, getNamazStats } from "@/lib/supabase/namazQueries";
import {
  ensureReadingProgress,
  getDailySurahTrackerForDate,
  getTodayReadingLogs,
} from "@/lib/supabase/readingQueries";
import { getAllSurahs } from "@/lib/alquran";
import { todayDateString } from "@/lib/reading";
import type { User } from "@/types";

export const dynamic = "force-dynamic";

const READING_PLAN_LABELS: Record<string, string> = {
  "30": "Complete the Quran in 30 days",
  "60": "Complete the Quran in 60 days",
  "90": "Complete the Quran in 90 days",
  "365": "Complete the Quran in one year",
  custom: "Your custom reading plan",
};

async function requireUserId(): Promise<string> {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);
  if (!user) redirect("/login");
  return user.id;
}

async function requireProfile(userId: string): Promise<User> {
  const supabase = await createServerSupabaseClient();
  try {
    return await getUserProfile(supabase, userId);
  } catch {
    return {
      id: userId,
      email: "",
      name: "Reader",
      streak: 0,
      mercy_days: 1,
      reading_plan: "90",
      daily_goal: 5,
      last_active: null,
      preferred_language: "english",
      created_at: new Date().toISOString(),
    };
  }
}

async function WelcomeSection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();
  const profile = await requireProfile(userId);
  const now = new Date();

  const [history, readingProgress] = await Promise.all([
    getPrayerHistory30Days(supabase, userId),
    ensureReadingProgress(supabase, userId),
  ]);
  const namazStats = await getNamazStats(supabase, userId, history);

  return (
    <WelcomeHeader
      profile={profile}
      greeting={getTimeGreeting(profile.name, now)}
      englishDate={formatEnglishDate(now)}
      hijriDate={formatHijriDate(now)}
      prayerStreak={namazStats.currentStreak}
      readingStreak={readingProgress.reading_streak}
    />
  );
}

async function DailyVerseSection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();
  const { surah, ayah } = getVerseOfDay();

  const [ayahData, surahData, reflectedToday] = await Promise.all([
    getAyah(surah, ayah),
    getSurah(surah),
    hasReflectedOnVerseToday(supabase, userId, surah, ayah),
  ]);

  return (
    <DailyVerseCard
      surah={surah}
      ayah={ayah}
      surahName={surahData.englishName}
      arabicText={ayahData.text}
      translation={ayahData.translation}
      reflectedToday={reflectedToday}
    />
  );
}

async function DailyWirdSection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();
  const today = todayDateString();

  const [surahs, todayTracker, todayLogs] = await Promise.all([
    getAllSurahs(),
    getDailySurahTrackerForDate(supabase, userId, today),
    getTodayReadingLogs(supabase, userId, today),
  ]);

  const todayAyahs = todayLogs.reduce((sum, log) => sum + log.total_ayahs_read, 0);

  return (
    <DailyWirdWidget
      userId={userId}
      surahs={surahs}
      todayTracker={todayTracker}
      todayAyahs={todayAyahs}
    />
  );
}

async function DailyAdhkarSection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();
  const summary = await getAdhkarSummary(supabase, userId);

  return (
    <DailyAdhkarWidget
      morning={summary.morning}
      evening={summary.evening}
      morningStreak={summary.streaks.morning_current_streak}
      eveningStreak={summary.streaks.evening_current_streak}
    />
  );
}

async function DailyIbadahSection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();

  const [prayers, dailyTasbeeh] = await Promise.all([
    ensureTodayPrayers(supabase, userId),
    ensureDailyTasbeeh(supabase, userId),
  ]);

  const prayed =
    prayers.filter((p) => p.status === "prayed" || p.status === "qaza").length;
  const pending = prayers.filter((p) => p.status === "pending").length;
  const qazaToday = prayers.filter((p) => p.status === "qaza").length;

  const tasbeehTotal = dailyTasbeeh.reduce(
    (acc, row) => ({
      current: acc.current + row.current_count,
      target: acc.target + row.target_count,
    }),
    { current: 0, target: 0 }
  );

  const highlightNames = ["SubhanAllah", "Alhamdulillah", "AllahuAkbar"];
  const tasbeehItems = highlightNames.map((name) => {
    const row = dailyTasbeeh.find((t) => t.name === name);
    return {
      name,
      current: row?.current_count ?? 0,
      target: row?.target_count ?? 0,
      completed: row?.completed ?? false,
      inProgress: (row?.current_count ?? 0) > 0 && !row?.completed,
    };
  });

  return (
    <DailyIbadahWidget
      prayers={{
        prayed,
        total: 5,
        pending,
        qazaToday,
      }}
      tasbeehTotal={tasbeehTotal}
      tasbeehItems={tasbeehItems}
    />
  );
}

async function ReadingPlanSection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();
  const profile = await requireProfile(userId);

  const [versesCompleted, lastRead, activity] = await Promise.all([
    getVerseReadCount(supabase, userId),
    getLastReadVerse(supabase, userId),
    getSurahActivity(supabase, userId),
  ]);

  const planTarget = getReadingPlanTarget(profile.reading_plan, profile.daily_goal);
  const surahCompletion = buildSurahCompletionMap(
    activity.readSurahs,
    activity.tadabburSurahs
  );

  return (
    <ReadingPlanProgress
      versesCompleted={versesCompleted}
      planTarget={planTarget}
      readingPlanLabel={
        READING_PLAN_LABELS[profile.reading_plan] ?? READING_PLAN_LABELS.custom
      }
      serverLastRead={lastRead}
      surahCompletion={surahCompletion}
    />
  );
}

async function RecentActivitySection() {
  const userId = await requireUserId();
  const supabase = await createServerSupabaseClient();
  const notes = await getRecentNotes(supabase, userId, 3);

  return <RecentActivity notes={notes} />;
}

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8 pb-10">
      <Suspense fallback={<WelcomeHeaderSkeleton />}>
        <WelcomeSection />
      </Suspense>

      <Suspense fallback={<DailyVerseSkeleton />}>
        <DailyVerseSection />
      </Suspense>

      <Suspense fallback={<DailyAdhkarSkeleton />}>
        <DailyAdhkarSection />
      </Suspense>

      <Suspense fallback={<DailyIbadahSkeleton />}>
        <DailyIbadahSection />
      </Suspense>

      <Suspense fallback={<DailyWirdSkeleton />}>
        <DailyWirdSection />
      </Suspense>

      <Suspense fallback={<ReadingPlanSkeleton />}>
        <ReadingPlanSection />
      </Suspense>

      <Suspense fallback={<RecentActivitySkeleton />}>
        <RecentActivitySection />
      </Suspense>
    </div>
  );
}
