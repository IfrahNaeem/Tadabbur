export type PrayerTimings = {
  Fajr: string;
  Zuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
};

export type HijriDate = {
  day: string;
  month: { number: number; en: string; ar: string };
  year: string;
  weekday: { en: string; ar: string };
  formatted: string;
};

export type PrayerTimesPayload = {
  timings: PrayerTimings;
  hijri: HijriDate;
  gregorian: string;
};

const CACHE_KEY = "prayer-times-cache";

type CacheEntry = PrayerTimesPayload & {
  city: string;
  country: string;
  date: string;
};

function readCache(city: string, country: string, date: string): PrayerTimesPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const entry = JSON.parse(raw) as CacheEntry;
    if (entry.city === city && entry.country === country && entry.date === date) {
      return {
        timings: entry.timings,
        hijri: entry.hijri,
        gregorian: entry.gregorian,
      };
    }
  } catch {
    /* ignore */
  }
  return null;
}

function writeCache(
  city: string,
  country: string,
  date: string,
  payload: PrayerTimesPayload
): void {
  if (typeof window === "undefined") return;
  const entry: CacheEntry = { city, country, date, ...payload };
  localStorage.setItem(CACHE_KEY, JSON.stringify(entry));
}

export async function fetchPrayerTimes(
  city: string,
  country: string,
  date = new Date().toISOString().slice(0, 10)
): Promise<PrayerTimesPayload> {
  const cached = readCache(city, country, date);
  if (cached) return cached;

  const params = new URLSearchParams({
    city,
    country,
    method: "1",
  });

  const res = await fetch(`https://api.aladhan.com/v1/timingsByCity?${params}`);
  if (!res.ok) throw new Error("Failed to fetch prayer times");

  const json = (await res.json()) as {
    data: {
      timings: Record<string, string>;
      date: {
        readable: string;
        hijri: {
          day: string;
          month: { number: number; en: string; ar: string };
          year: string;
          weekday: { en: string; ar: string };
        };
      };
    };
  };

  const t = json.data.timings;
  const hijri = json.data.date.hijri;

  const payload: PrayerTimesPayload = {
    timings: {
      Fajr: stripTz(t.Fajr),
      Zuhr: stripTz(t.Zuhr),
      Asr: stripTz(t.Asr),
      Maghrib: stripTz(t.Maghrib),
      Isha: stripTz(t.Isha),
    },
    hijri: {
      day: hijri.day,
      month: hijri.month,
      year: hijri.year,
      weekday: hijri.weekday,
      formatted: `${hijri.day} ${hijri.month.en} ${hijri.year} AH`,
    },
    gregorian: json.data.date.readable,
  };

  writeCache(city, country, date, payload);
  return payload;
}

function stripTz(time: string): string {
  return time.split(" ")[0] ?? time;
}

export function formatPrayerTime(time: string): string {
  const [h, m] = time.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 || 12;
  return `${hour12}:${m.toString().padStart(2, "0")} ${period}`;
}
