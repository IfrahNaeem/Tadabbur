"use client";

import { useCallback, useEffect, useState } from "react";
import { isFriday, todayDateString } from "@/lib/reading";

const STORAGE_KEY = "reading-notification-prefs";
const FIRED_KEY = "reading-notifications-fired";

export type ReadingNotificationPrefs = {
  enabled: boolean;
  morningReminder: boolean;
  eveningReminder: boolean;
  fridayReminder: boolean;
};

const DEFAULT_PREFS: ReadingNotificationPrefs = {
  enabled: true,
  morningReminder: true,
  eveningReminder: true,
  fridayReminder: true,
};

function loadPrefs(): ReadingNotificationPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_PREFS;
}

function loadFiredToday(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as { date: string; keys: string[] };
      if (parsed.date === todayDateString()) return new Set(parsed.keys);
    }
  } catch {
    /* ignore */
  }
  return new Set();
}

function saveFiredToday(keys: Set<string>): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(
    FIRED_KEY,
    JSON.stringify({ date: todayDateString(), keys: Array.from(keys) })
  );
}

function scheduleAt(hour: number, minute: number, key: string, title: string, body: string) {
  const now = new Date();
  const target = new Date();
  target.setHours(hour, minute, 0, 0);
  const delay = target.getTime() - now.getTime();
  if (delay <= 0 || delay > 24 * 60 * 60_000) return null;

  return setTimeout(() => {
    const fired = loadFiredToday();
    if (fired.has(key)) return;
    fired.add(key);
    saveFiredToday(fired);
    new Notification(title, { body, icon: "/favicon.ico" });
  }, delay);
}

export function useReadingNotifications() {
  const [prefs, setPrefs] = useState<ReadingNotificationPrefs>(DEFAULT_PREFS);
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
    if (permission !== "granted" || !prefs.enabled) return;

    const timeouts: ReturnType<typeof setTimeout>[] = [];

    if (prefs.morningReminder) {
      const t = scheduleAt(
        6,
        0,
        "morning-wird",
        "Morning Wird",
        "📖 Time for your morning wird — Read Surah Yaseen"
      );
      if (t) timeouts.push(t);
    }

    if (prefs.eveningReminder) {
      const t = scheduleAt(
        22,
        0,
        "evening-wird",
        "Evening Wird",
        "🌙 Don't forget Al-Mulk and Al-Waqiah tonight"
      );
      if (t) timeouts.push(t);
    }

    if (prefs.fridayReminder && isFriday()) {
      const t = scheduleAt(
        8,
        0,
        "friday-kahf",
        "Jummah Mubarak",
        "🌟 Jummah Mubarak! Read Surah Al-Kahf today"
      );
      if (t) timeouts.push(t);
    }

    return () => timeouts.forEach(clearTimeout);
  }, [permission, prefs]);

  return { prefs, setPrefs, permission, requestPermission };
}
