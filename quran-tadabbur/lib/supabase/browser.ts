"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { Database } from "@/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "./env";

export type TypedSupabaseClient = SupabaseClient<Database>;

let browserClient: TypedSupabaseClient | undefined;

/** Browser Supabase client for Client Components */
export function createBrowserSupabaseClient(): TypedSupabaseClient {
  if (typeof window === "undefined") {
    const { url, anonKey } = getSupabaseEnv();
    return createBrowserClient<Database>(url, anonKey);
  }

  if (!browserClient) {
    const { url, anonKey } = getSupabaseEnv();
    browserClient = createBrowserClient<Database>(url, anonKey);
  }

  return browserClient;
}

/** @deprecated Use createBrowserSupabaseClient */
export const getSupabase = createBrowserSupabaseClient;
