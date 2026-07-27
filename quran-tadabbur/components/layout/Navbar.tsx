"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  Flame,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import type { User as AuthUser } from "@supabase/supabase-js";
import { cn } from "@/lib/utils";
import { createBrowserSupabaseClient, signOut } from "@/lib/supabase";
import type { User as UserProfile } from "@/types";

const NAV_LINKS = [
  { href: "/dashboard", label: "Home" },
  { href: "/surah", label: "Quran" },
  { href: "/adhkar", label: "Adhkar" },
  { href: "/reading", label: "📖 Reading" },
  { href: "/journal", label: "Journal" },
  { href: "/progress", label: "Progress" },
  { href: "/community", label: "Community" },
] as const;

interface NavbarProps {
  bannerOffset?: number;
}

export default function Navbar({ bannerOffset = 0 }: NavbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [journalCount, setJournalCount] = useState(0);
  const [hasClaudeInsights, setHasClaudeInsights] = useState(false);

  const loadProfile = useCallback(async (userId: string) => {
    const supabase = createBrowserSupabaseClient();
    const { data } = await supabase
      .from("users")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    setProfile(data);

    const { count } = await supabase
      .from("tadabbur_notes")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId);
    setJournalCount(count ?? 0);

    const { count: insightCount } = await supabase
      .from("tadabbur_notes")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .not("claude_response", "is", null);
    setHasClaudeInsights((insightCount ?? 0) > 0);
  }, []);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    async function initAuth() {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser();
      setUser(currentUser);
      if (currentUser) {
        await loadProfile(currentUser.id);
      }
      setAuthReady(true);
    }

    void initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        void loadProfile(nextUser.id);
      } else {
        setProfile(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadProfile]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const streak = profile?.streak ?? 0;
  const displayName = profile?.name ?? user?.email ?? "Reader";
  const initial = (displayName.trim()[0] ?? "R").toUpperCase();

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    if (href === "/surah") {
      return pathname === "/surah" || pathname.startsWith("/surah/");
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const handleSignOut = async () => {
    const supabase = createBrowserSupabaseClient();
    await signOut(supabase);
    setUser(null);
    setProfile(null);
    router.push("/");
    router.refresh();
  };

  const navLinkClass = (href: string) =>
    cn(
      "text-sm transition-colors underline-offset-4",
      isActive(href)
        ? "text-gold underline decoration-gold"
        : "text-cream/90 hover:text-cream hover:underline decoration-gold/70"
    );

  const journalLabel =
    journalCount > 0 ? `Journal (${journalCount})` : "Journal";

  return (
    <>
      <header
        className="fixed inset-x-0 z-50 h-14 md:h-16 bg-navy border-b border-gold/30"
        style={{ top: bannerOffset }}
      >
        <div className="h-full max-w-[1600px] mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 shrink-0">
            <span className="text-xl font-bold leading-none">
              <span className="text-white">Quran </span>
              <span className="text-gold">Tadabbur</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6">
            {NAV_LINKS.map(({ href, label }) => {
              const displayLabel = href === "/journal" ? journalLabel : label;
              const showInsightDot =
                href === "/journal" && hasClaudeInsights && !isActive(href);

              return (
                <Link key={href} href={href} className={navLinkClass(href)}>
                  <span className="inline-flex items-center gap-1.5">
                    {displayLabel}
                    {showInsightDot && (
                      <span
                        className="h-2 w-2 rounded-full bg-gold shrink-0"
                        title="You have Claude insights"
                      />
                    )}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Right section */}
          <div className="flex items-center gap-3">
            {authReady && user ? (
              <>
                <div
                  className="hidden sm:flex items-center gap-1.5 text-gold"
                  title="Current streak"
                >
                  <Flame className="h-4 w-4" />
                  <span className="text-sm font-semibold">{streak}</span>
                </div>

                <DropdownMenu.Root>
                  <DropdownMenu.Trigger asChild>
                    <button
                      type="button"
                      className="hidden md:flex h-9 w-9 rounded-full bg-navy-light border border-gold/40 items-center justify-center text-gold text-sm font-bold hover:border-gold transition-colors focus:outline-none focus:ring-2 focus:ring-gold/50"
                      aria-label="User menu"
                    >
                      {initial}
                    </button>
                  </DropdownMenu.Trigger>
                  <DropdownMenu.Portal>
                    <DropdownMenu.Content
                      className="min-w-[180px] rounded-xl bg-navy border border-gold/20 shadow-xl p-1.5 z-[60]"
                      sideOffset={8}
                      align="end"
                    >
                      <DropdownMenu.Item asChild>
                        <Link
                          href="/dashboard"
                          className="block px-3 py-2 text-sm text-cream rounded-lg hover:bg-navy-light outline-none cursor-pointer"
                        >
                          Profile
                        </Link>
                      </DropdownMenu.Item>
                      <DropdownMenu.Item asChild>
                        <Link
                          href="/journal"
                          className="block px-3 py-2 text-sm text-cream rounded-lg hover:bg-navy-light outline-none cursor-pointer"
                        >
                          My Journal
                        </Link>
                      </DropdownMenu.Item>
                      <DropdownMenu.Item asChild>
                        <Link
                          href="/progress"
                          className="block px-3 py-2 text-sm text-cream rounded-lg hover:bg-navy-light outline-none cursor-pointer"
                        >
                          Progress
                        </Link>
                      </DropdownMenu.Item>
                      <DropdownMenu.Item asChild>
                        <Link
                          href="/settings"
                          className="block px-3 py-2 text-sm text-cream rounded-lg hover:bg-navy-light outline-none cursor-pointer"
                        >
                          Settings
                        </Link>
                      </DropdownMenu.Item>
                      <DropdownMenu.Separator className="h-px bg-gold/20 my-1" />
                      <DropdownMenu.Item
                        className="px-3 py-2 text-sm text-cream rounded-lg hover:bg-navy-light outline-none cursor-pointer"
                        onSelect={() => void handleSignOut()}
                      >
                        <span className="flex items-center gap-2">
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </span>
                      </DropdownMenu.Item>
                    </DropdownMenu.Content>
                  </DropdownMenu.Portal>
                </DropdownMenu.Root>
              </>
            ) : authReady ? (
              <div className="hidden sm:flex items-center gap-3">
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm font-medium text-white border border-white/80 rounded-lg hover:border-gold hover:text-gold transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/login"
                  className="px-4 py-2 text-sm font-semibold text-navy bg-gold rounded-lg hover:bg-gold-light transition-colors"
                >
                  Get Started
                </Link>
              </div>
            ) : (
              <div className="h-9 w-20 rounded-lg bg-navy-light/30 animate-pulse" />
            )}

            <button
              type="button"
              className="md:hidden p-2 text-cream hover:text-gold transition-colors"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-6 w-6" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile top drawer */}
      {mobileOpen && (
        <>
          <div
            className="fixed inset-0 z-[60] bg-black/40 md:hidden"
            onClick={() => setMobileOpen(false)}
            aria-hidden
          />
          <div className="fixed top-0 inset-x-0 z-[70] bg-navy border-b border-gold/30 shadow-2xl md:hidden">
            <div className="flex items-center justify-between px-4 h-14 border-b border-gold/20">
              <span className="text-lg font-bold text-white">
                Menu
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 text-cream hover:text-gold transition-colors"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex flex-col px-4 py-3 gap-1">
              {NAV_LINKS.map(({ href, label }) => {
                const displayLabel = href === "/journal" ? journalLabel : label;
                return (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "px-3 py-3 text-base rounded-lg transition-colors",
                      isActive(href)
                        ? "text-gold bg-gold/10"
                        : "text-cream hover:text-gold hover:bg-navy-light"
                    )}
                  >
                    {displayLabel}
                  </Link>
                );
              })}
            </nav>

            {user ? (
              <div className="px-4 py-4 border-t border-gold/20 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-navy-light border border-gold/40 flex items-center justify-center text-gold font-bold">
                    {initial}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-cream truncate">{displayName}</p>
                    <p className="flex items-center gap-1 text-xs text-gold">
                      <Flame className="h-3 w-3" />
                      {streak} day streak
                    </p>
                  </div>
                </div>
                <Link
                  href="/settings"
                  onClick={() => setMobileOpen(false)}
                  className="flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-cream border border-gold/30 rounded-lg hover:bg-navy-light transition-colors"
                >
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-medium text-cream border border-gold/30 rounded-lg hover:bg-navy-light transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="px-4 py-4 border-t border-gold/20 flex flex-col gap-3">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-3 text-sm font-medium text-white border border-white/80 rounded-lg hover:border-gold hover:text-gold transition-colors"
                >
                  Login
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center px-4 py-3 text-sm font-semibold text-navy bg-gold rounded-lg hover:bg-gold-light transition-colors"
                >
                  Get Started
                </Link>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
