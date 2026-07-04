"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

export default function TadabburIntro() {
  const [open, setOpen] = useState(false);

  return (
    <div className="rounded-xl border border-gold/30 bg-white overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-cream/50 transition-colors"
      >
        <span className="text-sm font-semibold text-navy">What is Tadabbur?</span>
        {open ? (
          <ChevronUp className="h-4 w-4 text-navy-light shrink-0" />
        ) : (
          <ChevronDown className="h-4 w-4 text-navy-light shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-4 pb-4 text-sm text-navy-light leading-relaxed space-y-3 border-t border-cream-dark pt-3">
          <p>
            <strong className="text-navy">Tadabbur (تدبر)</strong> means deep reflection and
            pondering. Allah commands us in the Quran to make Tadabbur 17 times.
          </p>
          <p className="italic text-navy/80">
            &ldquo;Do they not reflect upon the Quran?&rdquo; (47:24)
          </p>
          <p>This journal is your personal space to:</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Record what each verse means to you personally</li>
            <li>Track your spiritual growth over time</li>
            <li>Build a relationship with the Quran beyond recitation</li>
            <li>Leave a legacy of reflection for your family</li>
          </ul>
        </div>
      )}
    </div>
  );
}
