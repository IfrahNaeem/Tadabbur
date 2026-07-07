"use client";

import Sidebar from "@/components/layout/Sidebar";
import AdhkarNotificationListener from "@/hooks/useAdhkarNotifications";
import type { User } from "@/types";
import type { User as AuthUser } from "@supabase/supabase-js";

interface AppShellProps {
  user: AuthUser;
  profile: User | null;
  children: React.ReactNode;
}

export default function AppShell({ user, profile, children }: AppShellProps) {
  return (
    <div className="min-h-screen bg-cream">
      <AdhkarNotificationListener userId={user.id} />
      <div className="flex">
        <Sidebar userId={user.id} profile={profile} />
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
