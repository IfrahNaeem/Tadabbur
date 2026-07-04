"use client";

import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import PrayerCard from "@/components/namaz/PrayerCard";
import NotificationSettings from "@/components/namaz/NotificationSettings";
import Button from "@/components/ui/Button";
import { usePrayerNotifications } from "@/hooks/usePrayerNotifications";
import {
  createBrowserSupabaseClient,
  updatePrayerStatus,
  updateUserLocation,
} from "@/lib/supabase";
import { isFriday, isRamadanMonth, todayDateString, type PrayerStatus } from "@/lib/namaz";
import { fetchPrayerTimes, type PrayerTimesPayload } from "@/lib/prayerTimes";
import type { NamazTracker } from "@/types";

type TodayTabProps = {
  userId: string;
  initialPrayers: NamazTracker[];
  city: string;
  country: string;
  onPrayersChange: (rows: NamazTracker[]) => void;
  onLocationChange: (city: string, country: string) => void;
};

export default function TodayTab({
  userId,
  initialPrayers,
  city,
  country,
  onPrayersChange,
  onLocationChange,
}: TodayTabProps) {
  const [prayers, setPrayers] = useState(initialPrayers);
  const [times, setTimes] = useState<PrayerTimesPayload | null>(null);
  const [loadingTimes, setLoadingTimes] = useState(true);
  const [editLocation, setEditLocation] = useState(false);
  const [cityInput, setCityInput] = useState(city);
  const [countryInput, setCountryInput] = useState(country);
  const [tarawihDone, setTarawihDone] = useState(false);
  const [tahajjudDone, setTahajjudDone] = useState(false);

  const { prefs, setPrefs, permission, requestPermission } = usePrayerNotifications(
    times?.timings ?? null
  );

  const loadTimes = useCallback(async () => {
    setLoadingTimes(true);
    try {
      const data = await fetchPrayerTimes(city, country);
      setTimes(data);
    } catch {
      setTimes(null);
    } finally {
      setLoadingTimes(false);
    }
  }, [city, country]);

  useEffect(() => {
    void loadTimes();
  }, [loadTimes]);

  const handleStatusChange = async (
    id: string,
    status: PrayerStatus,
    options?: { isQaza?: boolean; addToDebt?: boolean; removeFromDebt?: boolean }
  ) => {
    const supabase = createBrowserSupabaseClient();
    const updated = await updatePrayerStatus(supabase, userId, id, status, options);
    const next = prayers.map((p) => (p.id === id ? updated : p));
    setPrayers(next);
    onPrayersChange(next);
  };

  const saveLocation = async () => {
    const supabase = createBrowserSupabaseClient();
    await updateUserLocation(supabase, userId, cityInput.trim(), countryInput.trim());
    onLocationChange(cityInput.trim(), countryInput.trim());
    setEditLocation(false);
    void loadTimes();
  };

  const today = todayDateString();
  const friday = isFriday();
  const ramadan = times ? isRamadanMonth(times.hijri.month.number) : false;

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-cream/60 border border-cream-dark p-4 text-center">
        <p className="text-sm text-navy-light">{format(new Date(`${today}T12:00:00`), "EEEE, MMMM d, yyyy")}</p>
        {times && (
          <p className="text-navy font-medium mt-1 font-arabic" dir="rtl">
            {times.hijri.formatted}
          </p>
        )}
        {loadingTimes && <p className="text-xs text-navy-light mt-1">Loading prayer times…</p>}
        <p className="text-xs text-navy-light mt-2">
          📍 {city}, {country}{" "}
          <button
            type="button"
            className="text-gold underline ml-1"
            onClick={() => setEditLocation((e) => !e)}
          >
            Change
          </button>
        </p>
      </div>

      {editLocation && (
        <div className="rounded-xl border border-cream-dark bg-white p-4 space-y-3">
          <label className="block space-y-1">
            <span className="text-xs text-navy-light">City</span>
            <input
              className="w-full rounded-lg border border-cream-dark px-3 py-2 text-navy"
              value={cityInput}
              onChange={(e) => setCityInput(e.target.value)}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs text-navy-light">Country</span>
            <input
              className="w-full rounded-lg border border-cream-dark px-3 py-2 text-navy"
              value={countryInput}
              onChange={(e) => setCountryInput(e.target.value)}
            />
          </label>
          <Button size="sm" onClick={() => void saveLocation()}>
            Save location
          </Button>
        </div>
      )}

      <div className="space-y-4">
        {prayers.map((row) => (
          <PrayerCard
            key={row.id}
            row={row}
            time={times?.timings[row.prayer_name as keyof typeof times.timings]}
            showJummah={friday}
            onStatusChange={handleStatusChange}
          />
        ))}
      </div>

      {friday && (
        <div className="rounded-xl border border-gold/40 bg-gold/5 p-4">
          <p className="text-sm font-semibold text-navy">🕌 Jummah Mubarak</p>
          <p className="text-xs text-navy-light mt-1">
            Zuhr card above shows the Jummah rakaat breakdown on Fridays.
          </p>
        </div>
      )}

      {ramadan && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-navy">🌙 Ramadan Mode</p>
          <div className="rounded-xl border border-cream-dark bg-white p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-navy">Tarawih</p>
              <p className="text-xs text-navy-light">20 rakaat</p>
            </div>
            <Button
              size="sm"
              variant={tarawihDone ? "primary" : "ghost"}
              onClick={() => setTarawihDone((v) => !v)}
            >
              {tarawihDone ? "✓ Done" : "Mark done"}
            </Button>
          </div>
          <div className="rounded-xl border border-cream-dark bg-white p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-navy">Tahajjud</p>
              <p className="text-xs text-navy-light">Optional night prayer</p>
            </div>
            <Button
              size="sm"
              variant={tahajjudDone ? "primary" : "ghost"}
              onClick={() => setTahajjudDone((v) => !v)}
            >
              {tahajjudDone ? "✓ Done" : "Mark done"}
            </Button>
          </div>
        </div>
      )}

      <NotificationSettings
        prefs={prefs}
        setPrefs={setPrefs}
        permission={permission}
        onRequestPermission={() => void requestPermission()}
      />
    </div>
  );
}
