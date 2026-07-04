import { redirect } from "next/navigation";
import AppShell from "@/components/layout/AppShell";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getUserProfile } from "@/lib/supabase";

export const dynamic = "force-dynamic";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) {
    redirect("/login");
  }

  let profile = null;
  try {
    profile = await getUserProfile(user.id, supabase);
  } catch {
    // Profile may not exist yet if auth trigger hasn't run
  }

  return (
    <AppShell user={user} profile={profile}>
      {children}
    </AppShell>
  );
}
