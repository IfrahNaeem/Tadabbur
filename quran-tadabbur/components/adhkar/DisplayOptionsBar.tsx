"use client";

import { cn } from "@/lib/utils";
import type { AdhkarDisplayOptions } from "@/lib/adhkar";

type DisplayOptionsBarProps = {
  options: AdhkarDisplayOptions;
  onChange: (options: AdhkarDisplayOptions) => void;
  hasAudio: boolean;
};

const TOGGLES: {
  key: keyof AdhkarDisplayOptions;
  label: string;
  icon: string;
}[] = [
  { key: "arabic", label: "Arabic", icon: "🔤" },
  { key: "translation", label: "Translation", icon: "📝" },
  { key: "urdu", label: "Urdu", icon: "🔤" },
  { key: "audio", label: "Audio", icon: "🔊" },
];

export default function DisplayOptionsBar({
  options,
  onChange,
  hasAudio,
}: DisplayOptionsBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-cream-dark bg-cream/50 px-3 py-2">
      <span className="text-xs font-medium text-navy-light mr-1">Display:</span>
      {TOGGLES.map(({ key, label, icon }) => {
        const disabled = key === "audio" && !hasAudio;
        return (
          <button
            key={key}
            type="button"
            disabled={disabled}
            onClick={() => onChange({ ...options, [key]: !options[key] })}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
              disabled && "opacity-40 cursor-not-allowed",
              options[key]
                ? "bg-gold/20 text-navy border border-gold/40"
                : "bg-white text-navy-light border border-cream-dark hover:border-gold/30"
            )}
          >
            <span>{icon}</span>
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
