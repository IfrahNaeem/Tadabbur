"use client";

import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Button from "@/components/ui/Button";
import SurahSearchSelect from "@/components/reading/SurahSearchSelect";
import {
  ayahsInRange,
  estimateOneRukuAyahs,
  formatReadingDate,
  getTrackedSurahMeta,
  isFriday,
  readingTypeIcon,
  showReadingCelebration,
  todayDateString,
  TRACKED_SURAHS,
} from "@/lib/reading";
import { createBrowserSupabaseClient } from "@/lib/supabase";
import { logReading, quickLogFullSurah } from "@/lib/supabase/readingQueries";
import type { PhysicalReadingLog, Surah } from "@/types";
import { cn } from "@/lib/utils";

type LogReadingTabProps = {
  userId: string;
  surahs: Surah[];
  todayLogs: PhysicalReadingLog[];
  onLogsChange: (logs: PhysicalReadingLog[]) => void;
  onProgressRefresh: () => void;
  onSwitchTab: (tab: "progress") => void;
};

export default function LogReadingTab({
  userId,
  surahs,
  todayLogs,
  onLogsChange,
  onProgressRefresh,
  onSwitchTab,
}: LogReadingTabProps) {
  const today = todayDateString();
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(surahs[0] ?? null);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(25);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedSummary, setSavedSummary] = useState<{
    surahName: string;
    ayahs: number;
    todayTotal: number;
  } | null>(null);
  const [quickLoading, setQuickLoading] = useState<number | null>(null);

  const maxAyah = selectedSurah?.numberOfAyahs ?? 1;
  const ayahCount = ayahsInRange(fromAyah, toAyah);
  const todayTotal = todayLogs.reduce((s, l) => s + l.total_ayahs_read, 0);

  const preview = selectedSurah
    ? `You read Surah ${selectedSurah.englishName} Ayah ${fromAyah} to ${toAyah} — ${ayahCount} ayahs`
    : "";

  const handleSurahChange = (surah: Surah) => {
    setSelectedSurah(surah);
    setFromAyah(1);
    setToAyah(Math.min(25, surah.numberOfAyahs));
    setSavedSummary(null);
  };

  const clampTo = (from: number, to: number) => {
    const f = Math.max(1, Math.min(maxAyah, from));
    const t = Math.max(f, Math.min(maxAyah, to));
    setFromAyah(f);
    setToAyah(t);
  };

  const handleSave = async () => {
    if (!selectedSurah) return;
    setSaving(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const log = await logReading(supabase, {
        user_id: userId,
        surah_num: selectedSurah.number,
        surah_name: selectedSurah.englishName,
        from_ayah: fromAyah,
        to_ayah: toAyah,
        total_ayahs_read: ayahCount,
        read_date: today,
        notes: notes.trim() || null,
      });
      const updated = [...todayLogs, log];
      onLogsChange(updated);
      onProgressRefresh();
      setSavedSummary({
        surahName: selectedSurah.englishName,
        ayahs: ayahCount,
        todayTotal: updated.reduce((s, l) => s + l.total_ayahs_read, 0),
      });
      setNotes("");
      await showReadingCelebration();
    } finally {
      setSaving(false);
    }
  };

  const handleQuickLog = async (surahNum: number) => {
    const surah = surahs.find((s) => s.number === surahNum);
    const meta = getTrackedSurahMeta(surahNum);
    if (!surah || !meta) return;
    if (meta.frequency === "friday" && !isFriday()) return;

    setQuickLoading(surahNum);
    try {
      const supabase = createBrowserSupabaseClient();
      const log = await quickLogFullSurah(supabase, userId, surah);
      onLogsChange([...todayLogs, log]);
      onProgressRefresh();
      await showReadingCelebration();
    } finally {
      setQuickLoading(null);
    }
  };

  const quickButtons = useMemo(
    () =>
      TRACKED_SURAHS.map((meta) => {
        const already = todayLogs.some(
          (l) => l.surah_num === meta.surahNum && l.from_ayah === 1 && l.to_ayah >= meta.ayahCount
        );
        const disabled = meta.frequency === "friday" && !isFriday();
        return { meta, already, disabled };
      }),
    [todayLogs]
  );

  return (
    <div className="space-y-6">
      {/* Header card */}
      <div className="rounded-2xl bg-navy text-cream p-5 sm:p-6">
        <h2 className="text-lg font-bold flex items-center gap-2">📖 Log Your Quran Reading</h2>
        <p className="text-cream/80 text-sm mt-1">Reading physical Quran? Track your ayahs here.</p>
        <div className="mt-4 pt-4 border-t border-cream/20 flex flex-wrap gap-4 text-sm">
          <span>Today: {formatReadingDate(today)}</span>
          <span className="text-gold font-medium">Read so far today: {todayTotal} ayahs ✓</span>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {savedSummary ? (
          <motion.div
            key="success"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="rounded-2xl border-2 border-gold/40 bg-gold/10 p-6 text-center space-y-3"
          >
            <p className="text-xl font-bold text-navy">✅ Alhamdulillah!</p>
            <p className="text-navy">
              You logged {savedSummary.ayahs} ayahs from Surah {savedSummary.surahName}
            </p>
            <p className="text-gold-dark font-semibold">
              Today&apos;s total: {savedSummary.todayTotal} ayahs 🎉
            </p>
            <div className="flex flex-wrap gap-2 justify-center pt-2">
              <Button type="button" variant="primary" onClick={() => setSavedSummary(null)}>
                Log more
              </Button>
              <Button type="button" variant="secondary" onClick={() => onSwitchTab("progress")}>
                View progress
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="form"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="rounded-2xl border border-cream-dark bg-white p-5 sm:p-6 space-y-5"
          >
            {/* Surah */}
            <div>
              <p className="text-sm font-medium text-navy mb-2">Surah:</p>
              <SurahSearchSelect surahs={surahs} value={selectedSurah} onChange={handleSurahChange} />
            </div>

            {/* Ayah range */}
            <div>
              <div className="grid grid-cols-2 gap-4 mb-3">
                <div>
                  <label className="text-xs text-navy-light block mb-1">From Ayah</label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => clampTo(fromAyah - 1, toAyah)}
                      disabled={fromAyah <= 1}
                      className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={maxAyah}
                      value={fromAyah}
                      onChange={(e) => clampTo(Number(e.target.value) || 1, toAyah)}
                      className="w-full text-center rounded-lg border border-cream-dark py-2 font-semibold text-navy"
                    />
                    <button
                      type="button"
                      onClick={() => clampTo(fromAyah + 1, toAyah)}
                      disabled={fromAyah >= maxAyah}
                      className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="text-xs text-navy-light block mb-1">To Ayah</label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => clampTo(fromAyah, toAyah - 1)}
                      disabled={toAyah <= fromAyah}
                      className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <input
                      type="number"
                      min={fromAyah}
                      max={maxAyah}
                      value={toAyah}
                      onChange={(e) => clampTo(fromAyah, Number(e.target.value) || fromAyah)}
                      className="w-full text-center rounded-lg border border-cream-dark py-2 font-semibold text-navy"
                    />
                    <button
                      type="button"
                      onClick={() => clampTo(fromAyah, toAyah + 1)}
                      disabled={toAyah >= maxAyah}
                      className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <p className="text-sm text-gold-dark font-medium mb-3">📊 That is {ayahCount} ayahs</p>

              <div className="flex flex-wrap gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => clampTo(1, estimateOneRukuAyahs(maxAyah))}
                  className="px-3 py-1 rounded-lg text-xs border border-cream-dark hover:bg-cream"
                >
                  1 Ruku
                </button>
                <button
                  type="button"
                  onClick={() => clampTo(1, Math.ceil(maxAyah / 2))}
                  className="px-3 py-1 rounded-lg text-xs border border-cream-dark hover:bg-cream"
                >
                  Half Surah
                </button>
                <button
                  type="button"
                  onClick={() => clampTo(1, maxAyah)}
                  className="px-3 py-1 rounded-lg text-xs border border-cream-dark hover:bg-cream"
                >
                  Full Surah
                </button>
              </div>

              {preview && (
                <p className="text-sm text-navy-light italic rounded-xl bg-cream/60 p-3">{preview}</p>
              )}
            </div>

            <div>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add a note about your reading…"
                rows={2}
                className="w-full rounded-xl border border-cream-dark px-4 py-3 text-sm text-navy resize-none focus:outline-none focus:ring-2 focus:ring-gold/40"
              />
            </div>

            <Button
              type="button"
              variant="primary"
              className="w-full"
              disabled={saving || !selectedSurah || ayahCount <= 0}
              onClick={() => void handleSave()}
            >
              {saving ? "Saving…" : "✓ Log this reading"}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Today's log */}
      <section className="rounded-2xl border border-cream-dark bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-cream-dark bg-cream/50">
          <h3 className="font-semibold text-navy">Today&apos;s Reading Log</h3>
        </div>
        {todayLogs.length === 0 ? (
          <p className="px-4 py-6 text-sm text-navy-light text-center">No readings logged yet today.</p>
        ) : (
          <>
            <ul className="divide-y divide-cream-dark">
              {todayLogs.map((log) => (
                <li key={log.id} className="px-4 py-3 flex items-center justify-between gap-2 text-sm">
                  <span className="text-navy">
                    {readingTypeIcon(log.reading_type)} {log.surah_name} {log.surah_num}:{log.from_ayah}-
                    {log.to_ayah}
                  </span>
                  <span className="text-navy-light shrink-0">{log.total_ayahs_read} ayahs ✓</span>
                </li>
              ))}
            </ul>
            <div className="px-4 py-3 border-t border-cream-dark bg-cream/30 text-sm font-medium text-navy">
              Total today: {todayTotal} ayahs
            </div>
          </>
        )}
      </section>

      {/* Quick log */}
      <section className="space-y-2">
        <p className="text-sm font-medium text-navy">Quick log — full Surah</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {quickButtons.map(({ meta, already, disabled }) => (
            <button
              key={meta.surahNum}
              type="button"
              disabled={already || disabled || quickLoading === meta.surahNum}
              onClick={() => void handleQuickLog(meta.surahNum)}
              className={cn(
                "rounded-xl border px-4 py-3 text-sm text-left transition-colors",
                already
                  ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                  : disabled
                    ? "border-cream-dark bg-cream/50 text-navy-light cursor-not-allowed"
                    : "border-cream-dark hover:border-gold hover:bg-gold/5"
              )}
            >
              {already ? "✓" : "○"}{" "}
              {meta.frequency === "friday" && !isFriday()
                ? `Read ${meta.name} (Friday)`
                : `Read ${meta.name} today`}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
