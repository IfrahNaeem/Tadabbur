import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/supabase/queries";
import type { TypedSupabaseClient } from "@/lib/supabase/browser";
import type { User as AuthUser } from "@supabase/supabase-js";

export type AuthContext = {
  supabase: TypedSupabaseClient;
  user: AuthUser;
};

export function jsonError(message: string, status: number): NextResponse {
  return NextResponse.json({ error: message }, { status });
}

export async function requireAuth(): Promise<
  { ok: true; ctx: AuthContext } | { ok: false; response: NextResponse }
> {
  try {
    const supabase = await createServerSupabaseClient();
    const user = await getCurrentUser(supabase);

    if (!user) {
      return { ok: false, response: jsonError("Authentication required", 401) };
    }

    return { ok: true, ctx: { supabase, user } };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Authentication failed";
    return { ok: false, response: jsonError(message, 500) };
  }
}

/** Ensures the authenticated user matches the provided user id. */
export function assertUserMatch(authUserId: string, requestedUserId: string): NextResponse | null {
  if (authUserId !== requestedUserId) {
    return jsonError("Forbidden: user id does not match authenticated session", 403);
  }
  return null;
}

export function handleRouteError(error: unknown, fallback: string): NextResponse {
  if (error instanceof Error) {
    if (error.name === "ClaudeError") {
      return jsonError(error.message, 503);
    }
    if (error.name === "SupabaseAppError") {
      return jsonError(error.message, 500);
    }
    return jsonError(error.message, 500);
  }
  return jsonError(fallback, 500);
}
