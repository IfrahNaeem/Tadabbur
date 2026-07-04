"use client";

import type { PreferredLanguage } from "@/types";
import { cn } from "@/lib/utils";

const OPTIONS: { id: PreferredLanguage; label: string }[] = [
  { id: "english", label: "English" },
  { id: "urdu", label: "اردو" },
  { id: "both", label: "Both" },
];

export interface TranslationLanguageSelectorProps {
  value: PreferredLanguage;
  onChange: (value: PreferredLanguage) => void;
  className?: string;
}

export default function TranslationLanguageSelector({
  value,
  onChange,
  className,
}: TranslationLanguageSelectorProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {OPTIONS.map(({ id, label }) => {
        const active = value === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={cn(
              "rounded-full px-4 py-2 text-sm font-semibold transition-all duration-200",
              active
                ? "bg-gold text-navy shadow-sm"
                : "border-2 border-gold/60 text-gold-dark hover:bg-gold/10"
            )}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
