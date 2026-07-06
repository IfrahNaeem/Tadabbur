"use client";

import { BookOpen, Flame, Shield } from "lucide-react";
import type { User } from "@/types";

interface WelcomeHeaderProps {
  profile: User;
  englishDate: string;
  hijriDate: string;
  greeting: string;
  prayerStreak: number;
  readingStreak: number;
}

export default function WelcomeHeader({
  profile,
  englishDate,
  hijriDate,
  greeting,
  prayerStreak,
  readingStreak,
}: WelcomeHeaderProps) {
  return (
    <header className="space-y-2">
      <h1 className="text-3xl sm:text-4xl font-bold text-navy tracking-tight">
        {greeting}
      </h1>

      <div className="space-y-1">
        <p className="text-sm text-navy-light">{englishDate}</p>
        <p className="text-sm text-navy-light/80 font-arabic" dir="rtl">
          {hijriDate}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3 pt-3">
        <div className="inline-flex items-center gap-2 rounded-full bg-gold/15 px-4 py-2">
          <Flame className="h-5 w-5 text-gold" />
          <span className="text-sm font-semibold text-navy">
            {readingStreak} day reading streak
          </span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full bg-navy/10 px-4 py-2">
          <BookOpen className="h-4 w-4 text-navy" />
          <span className="text-sm font-semibold text-navy">
            {prayerStreak} day prayer streak
          </span>
        </div>

        <div
          className="inline-flex items-center gap-2 rounded-full bg-cream-dark px-4 py-2"
          title="Grace days before your streak resets if you miss a day"
        >
          <Shield className="h-4 w-4 text-navy-light" />
          <span className="text-sm text-navy-light">
            {profile.mercy_days} mercy day{profile.mercy_days !== 1 ? "s" : ""}{" "}
            remaining
          </span>
        </div>
      </div>
    </header>
  );
}
