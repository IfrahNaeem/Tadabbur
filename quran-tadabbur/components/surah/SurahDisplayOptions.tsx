"use client";

import { Minus, Plus } from "lucide-react";
import type { SurahDisplayPrefs, SurahFontSize } from "@/hooks/useSurahDisplayPrefs";
import { cn } from "@/lib/utils";

type SurahDisplayOptionsProps = {
  prefs: SurahDisplayPrefs;
  onChange: (patch: Partial<SurahDisplayPrefs>) => void;
};

function Toggle({
  label,
  on,
  onToggle,
}: {
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center justify-between gap-3 w-full sm:w-auto sm:min-w-[140px] rounded-lg px-3 py-2 bg-cream/50 hover:bg-cream transition-colors"
    >
      <span className="text-sm text-navy">{label}</span>
      <span
        className={cn(
          "text-xs font-bold uppercase tracking-wide px-2 py-0.5 rounded-full",
          on ? "bg-navy text-cream" : "bg-cream-dark text-navy-light"
        )}
      >
        {on ? "ON" : "OFF"}
      </span>
    </button>
  );
}

const FONT_ORDER: SurahFontSize[] = ["small", "medium", "large"];

export default function SurahDisplayOptions({
  prefs,
  onChange,
}: SurahDisplayOptionsProps) {
  const fontIndex = FONT_ORDER.indexOf(prefs.fontSize);

  const stepFont = (delta: number) => {
    const next = Math.min(2, Math.max(0, fontIndex + delta));
    onChange({ fontSize: FONT_ORDER[next] });
  };

  return (
    <div className="mx-4 sm:mx-6 my-4 rounded-xl border border-cream-dark bg-white p-4 shadow-sm space-y-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-navy-light">
        Display options
      </p>

      <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
        <Toggle
          label="Arabic"
          on={prefs.showArabic}
          onToggle={() => onChange({ showArabic: !prefs.showArabic })}
        />
        <Toggle
          label="English"
          on={prefs.showEnglish}
          onToggle={() => onChange({ showEnglish: !prefs.showEnglish })}
        />
        <Toggle
          label="Urdu"
          on={prefs.showUrdu}
          onToggle={() => onChange({ showUrdu: !prefs.showUrdu })}
        />
      </div>

      <div className="flex items-center gap-3 pt-1 border-t border-cream-dark">
        <span className="text-sm text-navy-light shrink-0">Font size</span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => stepFont(-1)}
            disabled={fontIndex <= 0}
            className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
            aria-label="Decrease Arabic font size"
          >
            <Minus className="h-4 w-4" />
            <span className="sr-only">A-</span>
          </button>
          <button
            type="button"
            onClick={() => onChange({ fontSize: "medium" })}
            className={cn(
              "px-3 py-2 rounded-lg text-sm font-semibold",
              prefs.fontSize === "medium"
                ? "bg-gold text-navy"
                : "border border-cream-dark text-navy hover:bg-cream"
            )}
          >
            A
          </button>
          <button
            type="button"
            onClick={() => stepFont(1)}
            disabled={fontIndex >= 2}
            className="p-2 rounded-lg border border-cream-dark hover:bg-cream disabled:opacity-40"
            aria-label="Increase Arabic font size"
          >
            <Plus className="h-4 w-4" />
            <span className="sr-only">A+</span>
          </button>
        </div>
      </div>
    </div>
  );
}
