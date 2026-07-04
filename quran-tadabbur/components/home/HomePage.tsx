"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BookOpen, PenLine, Users } from "lucide-react";

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}
import Button from "@/components/ui/Button";
import { createBrowserSupabaseClient } from "@/lib/supabase";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Verse Study",
    desc: "Read and reflect on verses with translations and audio",
  },
  {
    icon: PenLine,
    title: "Personal Journal",
    desc: "Record your tadabbur reflections and insights",
  },
  {
    icon: Users,
    title: "Community",
    desc: "Share reflections and learn from others",
  },
] as const;

export default function HomePage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  useEffect(() => {
    const supabase = createBrowserSupabaseClient();

    async function checkAuth() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      setIsLoggedIn(!!user);
      setAuthReady(true);
    }

    void checkAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setIsLoggedIn(!!session?.user);
    });

    return () => subscription.unsubscribe();
  }, []);

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth" });
  };

  const primaryHref = isLoggedIn ? "/dashboard" : "/login";
  const primaryLabel = authReady
    ? isLoggedIn
      ? "Go to Dashboard"
      : "Get Started"
    : "Get Started";

  return (
    <div className="min-h-screen bg-navy-dark flex flex-col">
      <div className="relative overflow-hidden flex-1">
        <div className="absolute inset-0 bg-gradient-to-br from-navy-dark via-navy to-navy-light opacity-90" />

        <div className="relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-12rem)] px-6 text-center pt-8 pb-16">
          <BookOpen className="h-16 w-16 text-gold mb-6" />

          <h1 className="text-5xl md:text-6xl font-bold text-cream mb-4">
            Quran <span className="text-gold">Tadabbur</span>
          </h1>

          <p className="text-lg text-cream/80 max-w-xl mb-10 leading-relaxed">
            Deepen your connection with the Quran through guided reflection,
            word-by-word study, and personal journaling.
          </p>

          <div className="flex flex-col sm:flex-row gap-4">
            <Link href={primaryHref}>
              <Button size="lg">{primaryLabel}</Button>
            </Link>
          </div>

          <div
            id="features"
            className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-4xl w-full scroll-mt-28"
          >
            {FEATURES.map(({ icon: Icon, title, desc }) => (
              <div
                key={title}
                className="rounded-xl bg-navy/50 border border-navy-light p-6 text-left"
              >
                <Icon className="h-8 w-8 text-gold mb-3" />
                <h3 className="text-cream font-semibold mb-2">{title}</h3>
                <p className="text-cream/60 text-sm">{desc}</p>
              </div>
            ))}
          </div>

          <section className="mt-24 max-w-2xl w-full text-center">
            <h2 className="text-2xl md:text-3xl font-bold text-cream mb-3">
              Start your tadabbur journey today
            </h2>
            <p className="text-cream/60 mb-8">
              Free to use. No credit card required.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <Link href="/login?tab=signup">
                <Button size="lg">Create free account</Button>
              </Link>
              <button
                type="button"
                onClick={scrollToFeatures}
                className="inline-flex items-center justify-center rounded-lg font-medium transition-colors px-6 py-3 text-lg border-2 border-gold/60 text-cream hover:border-gold hover:text-gold"
              >
                See how it works
              </button>
            </div>
          </section>
        </div>
      </div>

      <footer className="relative z-10 bg-[#0F1A2E] border-t border-navy-light/30">
        <div className="max-w-6xl mx-auto px-6 py-10">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6 text-center md:text-left">
            <div className="space-y-1">
              <p className="text-lg font-bold">
                <span className="text-white">Quran </span>
                <span className="text-gold">Tadabbur</span>
              </p>
              <p className="text-sm text-cream/50">Built with ❤️ for the Ummah</p>
            </div>

            <nav className="flex items-center gap-6 text-sm text-cream/60">
              <Link href="#" className="hover:text-gold transition-colors">
                About
              </Link>
              <Link href="#" className="hover:text-gold transition-colors">
                Privacy
              </Link>
              <Link href="#" className="hover:text-gold transition-colors">
                Terms
              </Link>
            </nav>

            <a
              href="https://instagram.com/VisionWithIfra"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-gold hover:text-gold-light transition-colors font-medium"
            >
              <InstagramIcon className="h-5 w-5" />
              @VisionWithIfra
            </a>
          </div>

          <p className="mt-8 pt-6 border-t border-navy-light/20 text-center text-xs text-cream/40">
            © 2025 Quran Tadabbur. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
