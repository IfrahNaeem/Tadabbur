"use client";

import { useCallback, useEffect, useState } from "react";
import type { PrayerTimings } from "@/lib/prayerTimes";
import { PRAYER_NAMES, type PrayerName } from "@/lib/namaz";

export type NotificationPrefs = Record<
  PrayerName,
  { enabled: boolean; minutesBefore: number }
>;

const STORAGE_KEY = "namaz-notification-prefs";

const DEFAULT_PREFS: NotificationPrefs = {
  Fajr: { enabled: true, minutesBefore: 15 },
  Zuhr: { enabled: true, minutesBefore: 0 },
  Asr: { enabled: true, minutesBefore: 0 },
  Maghrib: { enabled: true, minutesBefore: 0 },
  Isha: { enabled: true, minutesBefore: 0 },
};

function loadPrefs(): NotificationPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_PREFS;
}

function parseTimeToday(time: string): Date {
  const [h, m] = time.split(":").map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d;
}

export function usePrayerNotifications(timings: PrayerTimings | null) {
  const [prefs, setPrefs] = useState<NotificationPrefs>(DEFAULT_PREFS);
  const [permission, setPermission] = useState<NotificationPermission>("default");

  useEffect(() => {
    setPrefs(loadPrefs());
    if (typeof window !== "undefined" && "Notification" in window) {
      setPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const requestPermission = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return false;
    const result = await Notification.requestPermission();
    setPermission(result);
    return result === "granted";
  }, []);

  useEffect(() => {
    if (!timings || permission !== "granted") return;

    const timeouts: ReturnType<typeof setTimeout>[] = [];

    for (const name of PRAYER_NAMES) {
      const pref = prefs[name];
      if (!pref.enabled) continue;

      const prayerTime = parseTimeToday(timings[name]);
      const notifyAt = new Date(prayerTime.getTime() - pref.minutesBefore * 60_000);
      const delay = notifyAt.getTime() - Date.now();

      if (delay > 0 && delay < 24 * 60 * 60_000) {
        const t = setTimeout(() => {
          new Notification(`${name} prayer`, {
            body:
              pref.minutesBefore > 0
                ? `${name} in ${pref.minutesBefore} minutes`
                : `It is time for ${name}`,
            icon: "/favicon.ico",
          });
        }, delay);
        timeouts.push(t);
      }
    }

    return () => timeouts.forEach(clearTimeout);
  }, [timings, prefs, permission]);

  return { prefs, setPrefs, permission, requestPermission };
}
