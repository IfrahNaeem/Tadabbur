"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import { X } from "lucide-react";
import { useTasbeehSounds } from "@/hooks/useTasbeehSounds";
import {
  createBrowserSupabaseClient,
  getCurrentUser,
  syncDailyTasbeehByName,
  updateTasbeehProgress,
} from "@/lib/supabase";
import { SALAH_SEQUENCE } from "@/lib/tasbeeh";
import type { PrayerName } from "@/lib/namaz";

export type FabTasbeeh = {
  id?: string;
  name: string;
  arabic: string;
  transliteration?: string | null;
  target_count: number;
  current_count: number;
};

type TasbeehFabContextValue = {
  open: boolean;
  setOpen: (open: boolean) => void;
  active: FabTasbeeh | null;
  loadTasbeeh: (t: Omit<FabTasbeeh, "current_count"> & { current_count?: number }) => void;
};

const STORAGE_KEY = "tasbeeh-fab-active";

const TasbeehFabContext = createContext<TasbeehFabContextValue | null>(null);

export function useTasbeehFab() {
  const ctx = useContext(TasbeehFabContext);
  if (!ctx) throw new Error("useTasbeehFab must be used within TasbeehFabProvider");
  return ctx;
}

export function useTasbeehFabOptional() {
  return useContext(TasbeehFabContext);
}

function loadStored(): FabTasbeeh | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as FabTasbeeh) : null;
  } catch {
    return null;
  }
}

const DEFAULT_PRESET = SALAH_SEQUENCE[0];

export function TasbeehFabProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const hideFab = pathname === "/" || pathname === "/login";
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<FabTasbeeh | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const lastSynced = useRef(0);
  const { playClickSound, playCompleteSound } = useTasbeehSounds(true);

  useEffect(() => {
    setActive(loadStored());
    void getCurrentUser().then((u) => setUserId(u?.id ?? null));
  }, []);

  useEffect(() => {
    if (active) localStorage.setItem(STORAGE_KEY, JSON.stringify(active));
  }, [active]);

  const loadTasbeeh = useCallback(
    (t: Omit<FabTasbeeh, "current_count"> & { current_count?: number }) => {
      const next: FabTasbeeh = {
        ...t,
        current_count: t.current_count ?? 0,
      };
      setActive(next);
      lastSynced.current = next.current_count;
      setOpen(true);
    },
    []
  );

  const saveProgress = useCallback(
    async (newCount: number, completed: boolean) => {
      if (!active?.id || !userId) return;
      const supabase = createBrowserSupabaseClient();
      const delta = Math.max(0, newCount - lastSynced.current);
      await updateTasbeehProgress(supabase, active.id, userId, newCount, completed);
      if (active.name && delta > 0) {
        await syncDailyTasbeehByName(supabase, userId, active.name as PrayerName, delta);
      }
      lastSynced.current = newCount;
    },
    [active, userId]
  );

  const handleCount = useCallback(async () => {
    if (!active) return;
    const newCount = active.current_count + 1;
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(10);
    playClickSound();

    const completed = newCount >= active.target_count;
    setActive({ ...active, current_count: newCount });

    if (newCount % 10 === 0 || completed) {
      void saveProgress(newCount, completed);
    }
    if (completed) playCompleteSound();
  }, [active, playClickSound, playCompleteSound, saveProgress]);

  const value = useMemo(
    () => ({ open, setOpen, active, loadTasbeeh }),
    [open, active, loadTasbeeh]
  );

  return (
    <TasbeehFabContext.Provider value={value}>
      {children}

      {!hideFab && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="fixed bottom-6 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gold text-2xl shadow-lg hover:bg-gold-light transition-transform hover:scale-105 active:scale-95"
          aria-label="Quick tasbeeh counter"
        >
          📿
        </button>
      )}

      {open && !hideFab && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-navy-dark/40 backdrop-blur-sm">
          <div
            className="w-full max-w-sm rounded-2xl bg-white border border-cream-dark shadow-2xl p-5 space-y-4"
            role="dialog"
            aria-label="Tasbeeh counter"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                {active ? (
                  <>
                    <p className="font-arabic text-xl text-navy text-right" dir="rtl">
                      {active.arabic}
                    </p>
                    <p className="text-sm font-medium text-navy truncate">
                      {active.transliteration ?? active.name}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-navy-light">Loading tasbeeh…</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg p-1 text-navy-light hover:bg-cream shrink-0"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {active ? (
              <>
                <div className="text-center py-2">
                  <p className="text-5xl font-bold text-gold">{active.current_count}</p>
                  <p className="text-sm text-navy-light">of {active.target_count}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCount()}
                  className="w-full rounded-full h-[72px] bg-gold text-navy-dark font-bold text-lg hover:bg-gold-light active:scale-[0.98] transition-transform"
                >
                  COUNT
                </button>
              </>
            ) : (
              <DefaultFabLoader
                onLoaded={(t) => {
                  setActive(t);
                  lastSynced.current = t.current_count;
                }}
              />
            )}
          </div>
        </div>
      )}
    </TasbeehFabContext.Provider>
  );
}

function DefaultFabLoader({ onLoaded }: { onLoaded: (t: FabTasbeeh) => void }) {
  useEffect(() => {
    async function load() {
      const stored = loadStored();
      if (stored) {
        onLoaded(stored);
        return;
      }
      const user = await getCurrentUser();
      if (!user) {
        onLoaded({
          name: DEFAULT_PRESET.name,
          arabic: DEFAULT_PRESET.arabic,
          transliteration: DEFAULT_PRESET.transliteration,
          target_count: DEFAULT_PRESET.target_count,
          current_count: 0,
        });
        return;
      }
      const supabase = createBrowserSupabaseClient();
      const { ensureCounterTasbeeh } = await import("@/lib/supabase/tasbeehQueries");
      const rows = await ensureCounterTasbeeh(supabase, user.id);
      const first = rows[0];
      if (first) {
        onLoaded({
          id: first.id,
          name: first.name,
          arabic: first.arabic ?? "",
          transliteration: first.transliteration,
          target_count: first.target_count,
          current_count: first.current_count,
        });
      }
    }
    void load();
  }, [onLoaded]);

  return <p className="text-center text-sm text-navy-light py-4">Preparing counter…</p>;
}
