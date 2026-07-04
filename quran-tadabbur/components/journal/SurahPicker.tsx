"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Minus, Plus, Search } from "lucide-react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { getAyah } from "@/lib/alquran";
import type { Surah } from "@/types";
import { cn } from "@/lib/utils";

type SurahPickerProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  surahs: Surah[];
  onStartReflecting: (payload: {
    surahNum: number;
    ayahNum: number;
    translation: string;
    urduTranslation: string;
  }) => void;
};

export default function SurahPicker({
  open,
  onOpenChange,
  surahs,
  onStartReflecting,
}: SurahPickerProps) {
  const [step, setStep] = useState<"surah" | "ayah">("surah");
  const [query, setQuery] = useState("");
  const [selectedSurah, setSelectedSurah] = useState<Surah | null>(null);
  const [ayahNum, setAyahNum] = useState(1);
  const [previewArabic, setPreviewArabic] = useState("");
  const [previewLoading, setPreviewLoading] = useState(false);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!open) {
      setStep("surah");
      setQuery("");
      setSelectedSurah(null);
      setAyahNum(1);
      setPreviewArabic("");
    }
  }, [open]);

  const filteredSurahs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return surahs;
    return surahs.filter(
      (s) =>
        s.englishName.toLowerCase().includes(q) ||
        s.name.includes(query.trim()) ||
        String(s.number).includes(q)
    );
  }, [surahs, query]);

  useEffect(() => {
    if (step !== "ayah" || !selectedSurah) return;

    let cancelled = false;
    setPreviewLoading(true);

    getAyah(selectedSurah.number, ayahNum)
      .then((ayah) => {
        if (!cancelled) setPreviewArabic(ayah.text);
      })
      .catch(() => {
        if (!cancelled) setPreviewArabic("");
      })
      .finally(() => {
        if (!cancelled) setPreviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [step, selectedSurah, ayahNum]);

  const handleSelectSurah = (surah: Surah) => {
    setSelectedSurah(surah);
    setAyahNum(1);
    setStep("ayah");
  };

  const handleStart = async () => {
    if (!selectedSurah) return;
    setStarting(true);
    try {
      const ayah = await getAyah(selectedSurah.number, ayahNum);
      onStartReflecting({
        surahNum: selectedSurah.number,
        ayahNum,
        translation: ayah.translation,
        urduTranslation: ayah.urdu_translation,
      });
      onOpenChange(false);
    } finally {
      setStarting(false);
    }
  };

  const maxAyah = selectedSurah?.numberOfAyahs ?? 1;

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={step === "surah" ? "Write New Reflection" : `Surah ${selectedSurah?.englishName}`}
      className="max-w-lg max-h-[85vh] overflow-hidden flex flex-col"
    >
      {step === "surah" ? (
        <div className="space-y-4">
          <p className="text-sm text-navy-light">Which Surah are you reflecting on?</p>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-navy-light" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or number..."
              className="w-full rounded-xl border border-cream-dark bg-white py-2.5 pl-10 pr-4 text-sm text-navy focus:outline-none focus:ring-2 focus:ring-gold/40"
            />
          </div>
          <ul className="max-h-[50vh] overflow-y-auto space-y-1 pr-1">
            {filteredSurahs.map((surah) => (
              <li key={surah.number}>
                <button
                  type="button"
                  onClick={() => handleSelectSurah(surah)}
                  className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-cream transition-colors"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-navy text-cream text-xs font-bold">
                    {surah.number}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-arabic text-navy text-right leading-snug">
                      {surah.name}
                    </span>
                    <span className="block text-sm text-navy-light truncate">
                      {surah.englishName} · {surah.numberOfAyahs} ayahs
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => setStep("surah")}
            className="text-sm text-gold-dark hover:underline"
          >
            ← Change Surah
          </button>

          <div>
            <p className="text-sm font-medium text-navy mb-2">
              Which Ayah? (1 to {maxAyah})
            </p>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setAyahNum((n) => Math.max(1, n - 1))}
                disabled={ayahNum <= 1}
                className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                type="number"
                min={1}
                max={maxAyah}
                value={ayahNum}
                onChange={(e) => {
                  const v = Number.parseInt(e.target.value, 10);
                  if (!Number.isNaN(v)) {
                    setAyahNum(Math.min(maxAyah, Math.max(1, v)));
                  }
                }}
                className="w-20 text-center rounded-xl border border-cream-dark py-2 text-navy font-semibold"
              />
              <button
                type="button"
                onClick={() => setAyahNum((n) => Math.min(maxAyah, n + 1))}
                disabled={ayahNum >= maxAyah}
                className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-navy/5 p-4 min-h-[80px]">
            {previewLoading ? (
              <div className="flex justify-center py-4">
                <Loader2 className="h-5 w-5 animate-spin text-gold" />
              </div>
            ) : (
              <p
                className="font-arabic text-lg text-navy text-right leading-[2]"
                dir="rtl"
                lang="ar"
              >
                {previewArabic || "…"}
              </p>
            )}
          </div>

          <Button
            type="button"
            variant="primary"
            className="w-full"
            disabled={starting}
            onClick={() => void handleStart()}
          >
            {starting ? (
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
            ) : null}
            Start reflecting →
          </Button>
        </div>
      )}
    </Modal>
  );
}
