"use client";

import { useCallback, useEffect, useState } from "react";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import { getAdhkarSummary } from "@/lib/supabase/duaQueries";

const STORAGE_KEY = "adhkar-notification-prefs";

type AdhkarNotificationPrefs = {
  morningEnabled: boolean;
  eveningEnabled: boolean;
  morningHour: number;
  eveningHour: number;
};

const DEFAULT_PREFS: AdhkarNotificationPrefs = {
  morningEnabled: true,
  eveningEnabled: true,
  morningHour: 6,
  eveningHour: 17,
};

function loadPrefs(): AdhkarNotificationPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_PREFS;
}

/** Schedules browser notifications for morning/evening adhkar reminders. */
export function useAdhkarNotifications(userId: string | null) {
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    setPermission(Notification.permission);
  }, []);

  useEffect(() => {
    if (!userId || permission !== "granted") return;

    const prefs = loadPrefs();
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    const now = new Date();

    async function schedule() {
      const supabase = createBrowserSupabaseClient();
      const summary = await getAdhkarSummary(supabase, userId!);

      const scheduleAt = (hour: number, body: string) => {
        const target = new Date();
        target.setHours(hour, 0, 0, 0);
        const delay = target.getTime() - now.getTime();
        if (delay > 0 && delay < 24 * 60 * 60_000) {
          const t = setTimeout(() => {
            new Notification("Daily Adhkar", { body, icon: "/favicon.ico" });
          }, delay);
          timeouts.push(t);
        }
      };

      if (prefs.morningEnabled && !summary.morning.done) {
        const streak = summary.streaks.morning_current_streak;
        const streakNote =
          streak > 0 ? ` Don't miss your ${streak}-day streak!` : "";
        scheduleAt(
          prefs.morningHour,
          `🌅 Start your day with morning Adhkar.${streakNote}`
        );
      }

      if (prefs.eveningEnabled && !summary.evening.done) {
        scheduleAt(
          prefs.eveningHour,
          "🌙 Time for evening Adhkar. Protect yourself before night falls."
        );
      }
    }

    void schedule();
    return () => timeouts.forEach(clearTimeout);
  }, [userId, permission]);
}

export default function AdhkarNotificationListener({ userId }: { userId: string }) {
  useAdhkarNotifications(userId);
  return null;
}
