import { redirect } from "next/navigation";
import NamazView from "@/components/namaz/NamazView";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getUserProfile } from "@/lib/supabase/queries";
import {
  ensureTodayPrayers,
  getNamazStats,
  getPrayerHistory30Days,
  getQazaDebt,
} from "@/lib/supabase/namazQueries";

export const dynamic = "force-dynamic";

export default async function NamazPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login?next=/namaz");
  }

  const profile = await getUserProfile(supabase, user.id);
  const city = profile.city ?? "Faisalabad";
  const country = profile.country ?? "Pakistan";

  const [prayers, debt, history] = await Promise.all([
    ensureTodayPrayers(supabase, user.id),
    getQazaDebt(supabase, user.id),
    getPrayerHistory30Days(supabase, user.id),
  ]);

  const stats = await getNamazStats(supabase, user.id, history);

  return (
    <NamazView
      userId={user.id}
      initialPrayers={prayers}
      initialDebt={debt}
      history={history}
      stats={stats}
      city={city}
      country={country}
    />
  );
}
