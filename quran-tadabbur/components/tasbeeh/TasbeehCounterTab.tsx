"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw } from "lucide-react";
import Button from "@/components/ui/Button";
import AddTasbeehModal, { type CustomTasbeehForm } from "@/components/tasbeeh/AddTasbeehModal";
import { useTasbeehSounds } from "@/hooks/useTasbeehSounds";
import {
  createBrowserSupabaseClient,
  createTasbeeh,
  resetTasbeehCount,
  syncDailyTasbeehByName,
  updateTasbeehProgress,
} from "@/lib/supabase";
import { SALAH_SEQUENCE, TARGET_OPTIONS, todayDateString } from "@/lib/tasbeeh";
import type { Tasbeeh } from "@/types";
import { cn } from "@/lib/utils";

type TasbeehCounterTabProps = {
  userId: string;
  counterRows: Tasbeeh[];
  customRows: Tasbeeh[];
  onProgressSaved: () => void;
  onRowsChange: (counter: Tasbeeh[], custom: Tasbeeh[]) => void;
};

const STORAGE_KEY = "tasbeeh-counter-prefs";

type CounterPrefs = {
  sound: boolean;
  vibrate: boolean;
  target: number;
};

function loadPrefs(): CounterPrefs {
  if (typeof window === "undefined") {
    return { sound: true, vibrate: true, target: 33 };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return JSON.parse(raw) as CounterPrefs;
  } catch {
    /* ignore */
  }
  return { sound: true, vibrate: true, target: 33 };
}

function ProgressRing({ progress, size = 200 }: { progress: number; size?: number }) {
  const stroke = 8;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(progress, 1));

  return (
    <svg width={size} height={size} className="absolute inset-0">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        className="text-cream-dark"
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="currentColor"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        className="text-gold transition-all duration-300"
      />
    </svg>
  );
}

function dotsProgress(current: number, target: number) {
  const filled = Math.min(Math.floor((current / target) * 10), 10);
  return "●".repeat(filled) + "○".repeat(10 - filled);
}

export default function TasbeehCounterTab({
  userId,
  counterRows,
  customRows,
  onProgressSaved,
  onRowsChange,
}: TasbeehCounterTabProps) {
  const allItems = useMemo(() => [...counterRows, ...customRows], [counterRows, customRows]);

  const [prefs, setPrefs] = useState<CounterPrefs>(loadPrefs);
  const [activeIndex, setActiveIndex] = useState(0);
  const [count, setCount] = useState(0);
  const [target, setTarget] = useState(prefs.target);
  const [salahMode, setSalahMode] = useState(false);
  const [salahStep, setSalahStep] = useState(0);
  const [completedFlash, setCompletedFlash] = useState(false);
  const [completedMessage, setCompletedMessage] = useState<string | null>(null);
  const [pulseKey, setPulseKey] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [sessionRowId, setSessionRowId] = useState<string | null>(null);
  const lastSyncedCount = useRef(0);

  const { playClickSound, playCompleteSound } = useTasbeehSounds(prefs.sound);

  const active = allItems[activeIndex] ?? null;

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  useEffect(() => {
    if (!active) return;
    setCount(active.current_count);
    setTarget(active.target_count);
    setSessionRowId(active.id);
    lastSyncedCount.current = active.current_count;
  }, [active?.id]);

  const saveProgress = useCallback(
    async (newCount: number, completed: boolean) => {
      const rowId = sessionRowId ?? active?.id;
      if (!rowId) return;
      const supabase = createBrowserSupabaseClient();
      const delta = Math.max(0, newCount - lastSyncedCount.current);
      await updateTasbeehProgress(supabase, rowId, userId, newCount, completed);
      if (active?.name && delta > 0) {
        await syncDailyTasbeehByName(supabase, userId, active.name, delta);
      }
      lastSyncedCount.current = newCount;
      onProgressSaved();

      const updatedCounter = counterRows.map((r) =>
        r.id === rowId ? { ...r, current_count: newCount, completed } : r
      );
      const updatedCustom = customRows.map((r) =>
        r.id === rowId ? { ...r, current_count: newCount, completed } : r
      );
      onRowsChange(updatedCounter, updatedCustom);
    },
    [sessionRowId, active?.id, active?.name, userId, counterRows, customRows, onProgressSaved, onRowsChange]
  );

  const handleComplete = useCallback(async () => {
    setCompletedFlash(true);
    playCompleteSound();
    const label = active?.transliteration ?? active?.name ?? "Tasbeeh";
    setCompletedMessage(`${label}! ✓ Completed`);

    setTimeout(() => {
      setCompletedFlash(false);
      setCompletedMessage(null);

      if (salahMode && salahStep < SALAH_SEQUENCE.length - 1) {
        const nextStep = salahStep + 1;
        setSalahStep(nextStep);
        const nextName = SALAH_SEQUENCE[nextStep].name;
        const nextIdx = allItems.findIndex((r) => r.name === nextName);
        if (nextIdx >= 0) {
          setActiveIndex(nextIdx);
          setCount(allItems[nextIdx].current_count);
          setTarget(allItems[nextIdx].target_count);
        } else {
          setCount(0);
          setTarget(SALAH_SEQUENCE[nextStep].target_count);
        }
      } else if (salahMode) {
        setSalahMode(false);
        setSalahStep(0);
      } else if (activeIndex < allItems.length - 1) {
        setActiveIndex((i) => i + 1);
      }
    }, 1200);
  }, [
    active,
    count,
    playCompleteSound,
    saveProgress,
    salahMode,
    salahStep,
    allItems,
    activeIndex,
  ]);

  const handleCount = useCallback(() => {
    const newCount = count + 1;
    setCount(newCount);
    setPulseKey((k) => k + 1);

    if (prefs.vibrate && typeof navigator !== "undefined" && navigator.vibrate) {
      navigator.vibrate(10);
    }
    playClickSound();

    if (newCount % 10 === 0 || newCount >= target) {
      void saveProgress(newCount, newCount >= target);
    }

    if (newCount >= target) {
      void handleComplete();
    }
  }, [count, target, prefs.vibrate, playClickSound, saveProgress, handleComplete]);

  const handleDecrement = () => {
    if (count <= 0) return;
    setCount((c) => c - 1);
  };

  const handleIncrement = () => handleCount();

  const handleReset = async () => {
    setCount(0);
    lastSyncedCount.current = 0;
    const rowId = sessionRowId ?? active?.id;
    if (!rowId) return;
    const supabase = createBrowserSupabaseClient();
    await resetTasbeehCount(supabase, rowId, userId);
    onProgressSaved();
    onRowsChange(
      counterRows.map((r) => (r.id === rowId ? { ...r, current_count: 0, completed: false } : r)),
      customRows.map((r) => (r.id === rowId ? { ...r, current_count: 0, completed: false } : r))
    );
  };

  const handleManualComplete = async () => {
    await saveProgress(count, true);
    void handleComplete();
  };

  const startSalahSequence = () => {
    setSalahMode(true);
    setSalahStep(0);
    const idx = allItems.findIndex((r) => r.name === SALAH_SEQUENCE[0].name);
    if (idx >= 0) {
      setActiveIndex(idx);
      setCount(allItems[idx].current_count);
      setTarget(allItems[idx].target_count);
    }
  };

  const handleAddCustom = async (form: CustomTasbeehForm) => {
    const supabase = createBrowserSupabaseClient();
    const row = await createTasbeeh(supabase, {
      user_id: userId,
      name: form.name.trim(),
      arabic: form.arabic.trim(),
      transliteration: form.transliteration.trim() || null,
      translation: form.translation.trim() || null,
      target_count: form.target_count,
      category: "custom",
      is_daily: false,
      date: todayDateString(),
    });
    const nextCustom = [...customRows, row];
    onRowsChange(counterRows, nextCustom);
    setActiveIndex(counterRows.length + nextCustom.length - 1);
  };

  const scrollToIndex = (dir: -1 | 1) => {
    if (allItems.length === 0) return;
    setActiveIndex((i) => (i + dir + allItems.length) % allItems.length);
  };

  const displayArabic = active?.arabic ?? "—";
  const displayTranslit = active?.transliteration ?? active?.name ?? "";
  const displayTranslation = active?.translation ?? "";
  const progress = target > 0 ? count / target : 0;

  return (
    <div className="space-y-6">
      {/* Swipeable selector */}
      <div className="relative">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollToIndex(-1)}
            className="rounded-full p-2 text-navy hover:bg-cream-dark"
            aria-label="Previous tasbeeh"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div
            className="flex-1 overflow-x-auto snap-x snap-mandatory flex gap-3 pb-2 scrollbar-hide"
            style={{ scrollSnapType: "x mandatory" }}
          >
            {allItems.map((item, i) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveIndex(i)}
                className={cn(
                  "snap-center shrink-0 w-[85%] sm:w-[70%] rounded-xl border p-4 text-left transition-all",
                  i === activeIndex
                    ? "border-gold bg-white shadow-md"
                    : "border-cream-dark bg-cream/50 opacity-80"
                )}
              >
                <p className="font-arabic text-2xl text-navy text-right" dir="rtl">
                  {item.arabic}
                </p>
                <p className="text-sm font-medium text-navy mt-1">{item.transliteration}</p>
                <p className="text-xs text-navy-light mt-1">
                  {item.current_count}/{item.target_count}
                </p>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => scrollToIndex(1)}
            className="rounded-full p-2 text-navy hover:bg-cream-dark"
            aria-label="Next tasbeeh"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="mt-2 w-full text-sm text-gold hover:text-gold-light font-medium"
        >
          + Add Custom Tasbeeh
        </button>
      </div>

      {/* Current display card */}
      <div
        className={cn(
          "rounded-2xl border border-cream-dark bg-white p-6 text-center transition-colors",
          completedFlash && "bg-emerald-50 border-emerald-300"
        )}
      >
        <p className="font-arabic text-3xl sm:text-4xl text-navy leading-relaxed" dir="rtl">
          {displayArabic}
        </p>
        <p className="text-lg font-semibold text-navy mt-2">{displayTranslit}</p>
        <p className="text-sm text-navy-light mt-1">{displayTranslation}</p>
        <p className="text-xs text-navy-light mt-4">
          Target: {target}{" "}
          <span className="tracking-widest text-gold">{dotsProgress(count, target)}</span>
        </p>
        <AnimatePresence>
          {completedMessage && (
            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-3 text-emerald-700 font-semibold"
            >
              {completedMessage}
            </motion.p>
          )}
        </AnimatePresence>
      </div>

      {/* Circular counter */}
      <div className="flex justify-center">
        <div className="relative flex items-center justify-center" style={{ width: 200, height: 200 }}>
          <ProgressRing progress={progress} size={200} />
          <motion.div
            key={pulseKey}
            initial={{ scale: 1 }}
            animate={{ scale: [1, 1.06, 1] }}
            transition={{ duration: 0.2 }}
            className="relative z-10 text-center"
          >
            <p className="text-5xl font-bold text-gold">{count}</p>
            <p className="text-sm text-navy-light">of {target}</p>
          </motion.div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-col items-center gap-4">
        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={handleDecrement}
            className="rounded-full h-12 w-12 flex items-center justify-center border border-cream-dark bg-white text-navy hover:bg-cream-dark"
            aria-label="Decrease count"
          >
            <Minus className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleCount}
            className="rounded-full h-[120px] w-[120px] flex items-center justify-center bg-gold text-navy-dark font-bold text-lg shadow-lg hover:bg-gold-light active:scale-95 transition-transform"
          >
            COUNT
          </button>
          <button
            type="button"
            onClick={handleIncrement}
            className="rounded-full h-12 w-12 flex items-center justify-center border border-cream-dark bg-white text-navy hover:bg-cream-dark"
            aria-label="Increase count"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
        <div className="flex w-full max-w-sm justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={() => void handleReset()}>
            <RotateCcw className="h-4 w-4 mr-1" />
            Reset
          </Button>
          <Button variant="secondary" size="sm" onClick={() => void handleManualComplete()}>
            Complete ✓
          </Button>
        </div>
        <Button variant="ghost" size="sm" onClick={startSalahSequence}>
          Start Salah Sequence
          {salahMode && (
            <span className="ml-2 text-xs text-gold">
              ({salahStep + 1}/{SALAH_SEQUENCE.length})
            </span>
          )}
        </Button>
      </div>

      {/* Settings row */}
      <div className="flex flex-wrap gap-2 justify-center text-sm">
        <button
          type="button"
          onClick={() => setPrefs((p) => ({ ...p, sound: !p.sound }))}
          className={cn(
            "rounded-full px-3 py-1.5 border",
            prefs.sound ? "border-gold bg-gold/10 text-navy" : "border-cream-dark text-navy-light"
          )}
        >
          🔊 Sound: {prefs.sound ? "ON" : "OFF"}
        </button>
        <button
          type="button"
          onClick={() => setPrefs((p) => ({ ...p, vibrate: !p.vibrate }))}
          className={cn(
            "rounded-full px-3 py-1.5 border",
            prefs.vibrate ? "border-gold bg-gold/10 text-navy" : "border-cream-dark text-navy-light"
          )}
        >
          📳 Vibrate: {prefs.vibrate ? "ON" : "OFF"}
        </button>
        <select
          value={target}
          onChange={(e) => {
            const t = Number(e.target.value);
            setTarget(t);
            setPrefs((p) => ({ ...p, target: t }));
          }}
          className="rounded-full px-3 py-1.5 border border-cream-dark bg-white text-navy text-sm"
        >
          {TARGET_OPTIONS.map((n) => (
            <option key={n} value={n}>
              Target: {n} ▼
            </option>
          ))}
        </select>
      </div>

      <AddTasbeehModal open={modalOpen} onOpenChange={setModalOpen} onSubmit={handleAddCustom} />
    </div>
  );
}
