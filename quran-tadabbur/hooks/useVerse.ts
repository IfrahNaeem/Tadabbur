"use client";

import { useState, useEffect } from "react";
import type { Ayah } from "@/types";
import { getVerse } from "@/lib/alquran";

export function useVerse(surah: number, ayah: number) {
  const [verse, setVerse] = useState<Ayah | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    setError(null);

    getVerse(surah, ayah)
      .then(setVerse)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [surah, ayah]);

  return { verse, loading, error };
}
