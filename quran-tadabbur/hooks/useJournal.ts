"use client";

import { useState, useEffect, useCallback } from "react";
import type { TadabburNote } from "@/types";
import { createBrowserSupabaseClient, getAllNotesByUser, getCurrentUser } from "@/lib/supabase";

export function useJournal(userId?: string) {
  const [entries, setEntries] = useState<TadabburNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [resolvedUserId, setResolvedUserId] = useState<string | undefined>(userId);

  useEffect(() => {
    if (userId) {
      setResolvedUserId(userId);
      return;
    }
    getCurrentUser().then((user) => {
      setResolvedUserId(user?.id);
    });
  }, [userId]);

  const fetchEntries = useCallback(async () => {
    if (!resolvedUserId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const supabase = createBrowserSupabaseClient();
      const data = await getAllNotesByUser(resolvedUserId, supabase);
      setEntries(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load journal");
    }
    setLoading(false);
  }, [resolvedUserId]);

  useEffect(() => {
    void fetchEntries();
  }, [fetchEntries]);

  return { entries, loading, error, refetch: fetchEntries };
}
