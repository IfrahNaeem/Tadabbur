"use client";

import { AnimatePresence, motion } from "framer-motion";
import type { PreferredLanguage } from "@/types";
import { cn } from "@/lib/utils";

export interface TranslationTextProps {
  language: PreferredLanguage;
  english: string;
  urdu: string;
  /** Use navy background styling (verse reader) */
  onNavy?: boolean;
  className?: string;
}

export default function TranslationText({
  language,
  english,
  urdu,
  onNavy = false,
  className,
}: TranslationTextProps) {
  const showEnglish = language === "english" || language === "both";
  const showUrdu = language === "urdu" || language === "both";

  if (!english && !urdu) {
    return <p className="text-sm text-navy-light">Translation unavailable.</p>;
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={language}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -6 }}
        transition={{ duration: 0.25 }}
        className={cn("space-y-3", className)}
      >
        {showEnglish && english && (
          <p
            className={cn(
              language === "both" ? "text-sm text-navy-light leading-relaxed" : "text-base leading-relaxed",
              onNavy && language === "english" ? "text-cream/90" : "text-navy"
            )}
          >
            {english}
          </p>
        )}

        {language === "both" && showEnglish && showUrdu && english && urdu && (
          <div className="h-px bg-gold/40 w-full" />
        )}

        {showUrdu && urdu && (
          <p
            className={cn(
              "urdu-text",
              language === "both" ? "text-lg" : "text-[18px]",
              onNavy ? "text-cream" : "text-navy"
            )}
            dir="rtl"
            lang="ur"
          >
            {urdu}
          </p>
        )}

        {language === "urdu" && !urdu && (
          <p className="text-sm text-navy-light">Urdu translation unavailable.</p>
        )}
      </motion.div>
    </AnimatePresence>
  );
}
