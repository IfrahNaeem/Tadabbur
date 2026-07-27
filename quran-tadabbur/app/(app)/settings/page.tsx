import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getUserProfile } from "@/lib/supabase/queries";
import DeleteAccountButton from "@/components/settings/DeleteAccountButton";

export const metadata = { title: "Account Settings — Quran Tadabbur" };

export default async function SettingsPage() {
  const supabase = await createServerSupabaseClient();
  const user = await getCurrentUser(supabase);

  if (!user) redirect("/login");

  const profile = await getUserProfile(supabase, user.id);

  return (
    <main className="min-h-screen bg-navy pt-20 pb-16">
      <div className="max-w-xl mx-auto px-4 sm:px-6 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-cream">Account Settings</h1>
          <p className="mt-1 text-sm text-cream/60">
            Manage your profile and account preferences.
          </p>
        </div>

        {/* Profile section */}
        <section className="rounded-xl border border-gold/20 bg-navy-light p-6 space-y-4">
          <h2 className="text-base font-semibold text-gold">Profile</h2>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-cream/60">Display name</span>
              <span className="text-cream font-medium">{profile.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-cream/60">Email</span>
              <span className="text-cream font-medium">{user.email}</span>
            </div>
          </div>
        </section>

        {/* Data & Privacy */}
        <section className="rounded-xl border border-gold/20 bg-navy-light p-6 space-y-4">
          <h2 className="text-base font-semibold text-gold">Data &amp; Privacy</h2>
          <ul className="text-xs text-cream/60 space-y-1.5 list-disc list-inside">
            <li>Your journal entries are stored securely in Supabase.</li>
            <li>
              Only your reflection content (not your email or name) is sent to
              the Claude AI for insights.
            </li>
            <li>
              Community posts are fully anonymous — no name or email is
              published.
            </li>
            <li>
              Prayer history and Qaza records are private and never shared with
              any third party.
            </li>
            <li>
              Passwords are managed entirely by Supabase Auth and are never
              stored in our database.
            </li>
          </ul>
        </section>

        {/* Danger zone */}
        <section className="rounded-xl border border-red-400/20 bg-navy-light p-6 space-y-4">
          <h2 className="text-base font-semibold text-red-400">Danger Zone</h2>
          <p className="text-xs text-cream/60 leading-relaxed">
            Deleting your account is permanent and cannot be undone. All your
            data — journal entries, prayer records, reading history, and your
            profile — will be removed immediately.
          </p>
          <DeleteAccountButton />
        </section>
      </div>
    </main>
  );
}
