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
  } catch {
    return { ok: false, response: jsonError("Authentication failed", 500) };
  }
}

/**
 * Guards Claude API routes. Returns a 503 NextResponse if ANTHROPIC_API_KEY
 * is missing, otherwise null (caller continues).
 */
export function requireClaudeKey(): NextResponse | null {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || key === "your_anthropic_api_key") {
    return NextResponse.json(
      { error: "AI features are temporarily unavailable. Please try again later." },
      { status: 503 }
    );
  }
  return null;
}

/** Ensures the authenticated user matches the provided user id. */
export function assertUserMatch(authUserId: string, requestedUserId: string): NextResponse | null {
  if (authUserId !== requestedUserId) {
    return jsonError("Forbidden", 403);
  }
  return null;
}

export function handleRouteError(error: unknown, fallback: string): NextResponse {
  if (error instanceof Error) {
    if (error.name === "ClaudeError") {
      // Surface user-friendly Claude errors (rate limits, model errors) but
      // never leak internal configuration messages.
      const safe = error.message.startsWith("ANTHROPIC_API_KEY")
        ? "AI features are temporarily unavailable."
        : error.message;
      return jsonError(safe, 503);
    }
    // SupabaseAppError and generic errors: log server-side, return generic message.
    console.error(`[API Error] ${fallback}:`, error.message);
    return jsonError("Something went wrong. Please try again.", 500);
  }
  console.error(`[API Error] ${fallback}:`, error);
  return jsonError(fallback, 500);
}
