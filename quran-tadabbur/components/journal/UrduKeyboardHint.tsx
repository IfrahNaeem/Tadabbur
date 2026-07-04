"use client";

import { useEffect, useState } from "react";
import { URDU_HINT_DISMISSED_KEY } from "@/lib/reflectionLanguages";

export default function UrduKeyboardHint() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (localStorage.getItem(URDU_HINT_DISMISSED_KEY) === "1") return;
    setVisible(true);
  }, []);

  if (!visible) return null;

  return (
    <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm text-navy space-y-2">
      <p className="font-semibold text-navy">💡 Urdu typing tips:</p>
      <ul className="space-y-1.5 text-navy-light list-none">
        <li>
          <span className="font-medium text-navy">Windows:</span> Press Win + Space to switch
          to Urdu keyboard
        </li>
        <li>
          <span className="font-medium text-navy">Mobile:</span> Hold globe icon on keyboard
          and select Urdu
        </li>
        <li>
          <span className="font-medium text-navy">Online:</span> Use Google Input Tools for
          Urdu typing
        </li>
      </ul>
      <p className="text-xs font-urdu text-navy" dir="rtl">
        💡 آپ اردو کیبورڈ استعمال کریں
      </p>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(URDU_HINT_DISMISSED_KEY, "1");
          setVisible(false);
        }}
        className="text-xs font-medium text-gold-dark hover:underline"
      >
        Got it, hide this
      </button>
    </div>
  );
}
