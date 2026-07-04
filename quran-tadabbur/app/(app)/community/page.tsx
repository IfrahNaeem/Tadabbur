import { redirect } from "next/navigation";
import CommunityFeed from "@/components/community/CommunityFeed";
import { getAllSurahs } from "@/lib/alquran";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getCommunityFeed,
  getCommunityReflectingTodayCount,
  getCurrentUser,
  getUserHeartedPostIds,
} from "@/lib/supabase/queries";

export const dynamic = "force-dynamic";

export default async function CommunityPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login");
  }

  const [feed, reflectingCount, surahs, heartedIds] = await Promise.all([
    getCommunityFeed(supabase, 1),
    getCommunityReflectingTodayCount(supabase),
    getAllSurahs(),
    getUserHeartedPostIds(supabase, user.id),
  ]);

  const surahNames = Object.fromEntries(
    surahs.map((surah) => [surah.number, surah.englishName])
  );

  return (
    <CommunityFeed
      userId={user.id}
      initialPosts={feed.posts}
      initialHasMore={feed.hasMore}
      reflectingCount={reflectingCount}
      surahNames={surahNames}
      initialHeartedIds={heartedIds}
    />
  );
}
