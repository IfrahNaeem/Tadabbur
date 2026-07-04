"use client";

import { useEffect } from "react";
import { LAST_READ_KEY } from "@/lib/dashboard";

interface LastReadTrackerProps {
  surah: number;
  ayah: number;
}

export default function LastReadTracker({ surah, ayah }: LastReadTrackerProps) {
  useEffect(() => {
    localStorage.setItem(LAST_READ_KEY, JSON.stringify({ surah, ayah }));
  }, [surah, ayah]);

  return null;
}
