import { NextResponse } from "next/server";
import { translateReflectionText } from "@/lib/claude";
import {
  handleRouteError,
  jsonError,
  requireAuth,
  requireClaudeKey,
} from "@/lib/api/auth";
import { sanitizeUserContent, MAX_NOTE_LENGTH } from "@/lib/sanitize";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";

export const maxDuration = 60;

const ENDPOINT = "translate";

export async function POST(request: Request) {
  const claudeGuard = requireClaudeKey();
  if (claudeGuard) return claudeGuard;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { text, from, to } = body;

    if (typeof text !== "string" || typeof from !== "string" || typeof to !== "string") {
      return jsonError("Invalid request body: text, from, and to are required", 400);
    }

    if (!text.trim()) {
      return jsonError("Text cannot be empty", 400);
    }

    if (text.length > MAX_NOTE_LENGTH) {
      return jsonError(`Text must be ${MAX_NOTE_LENGTH} characters or fewer`, 400);
    }

    const validLangs = ["urdu", "english"];
    if (!validLangs.includes(from) || !validLangs.includes(to)) {
      return jsonError("from and to must be 'urdu' or 'english'", 400);
    }

    if (from === to) {
      return NextResponse.json({ translation: text });
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const translation = await translateReflectionText(
      sanitizeUserContent(text),
      from as "urdu" | "english",
      to as "urdu" | "english"
    );

    return NextResponse.json({ translation });
  } catch (error) {
    return handleRouteError(error, "Failed to translate text");
  }
}
