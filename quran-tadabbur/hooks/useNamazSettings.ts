"use client";

import { useEffect, useState } from "react";

const QAZA_TARGET_KEY = "namaz-qaza-daily-target";

export function useQazaDailyTarget() {
  const [target, setTarget] = useState(1);

  useEffect(() => {
    const raw = localStorage.getItem(QAZA_TARGET_KEY);
    if (raw) setTarget(Number(raw) || 1);
  }, []);

  const updateTarget = (value: number) => {
    const v = Math.max(1, value);
    setTarget(v);
    localStorage.setItem(QAZA_TARGET_KEY, String(v));
  };

  return { target, updateTarget };
}
