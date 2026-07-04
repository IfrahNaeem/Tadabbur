"use client";

import { useState, useEffect, useCallback } from "react";
import type { ProgressData } from "@/types";
import { createBrowserSupabaseClient, getProgress } from "@/lib/supabase";

const EMPTY_PROGRESS: ProgressData = {
  total_verses_read: 0,
  total_tadabbur_written: 0,
  current_streak: 0,
  surahs_completed: [],
  pillar_breakdown: {},
};

export function useProgress(userId?: string) {
  const [progress, setProgress] = useState<ProgressData>(EMPTY_PROGRESS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProgress = useCallback(async () => {
    if (!userId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const supabase = createBrowserSupabaseClient();
      const data = await getProgress(userId, supabase);
      setProgress(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load progress");
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    fetchProgress();
  }, [fetchProgress]);

  return { progress, loading, error, refetch: fetchProgress };
}
