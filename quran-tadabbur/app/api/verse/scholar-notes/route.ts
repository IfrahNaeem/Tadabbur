import { NextResponse } from "next/server";
import { getScholarNotes } from "@/lib/claude";
import { handleRouteError, jsonError, requireAuth, requireClaudeKey } from "@/lib/api/auth";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";

const ENDPOINT = "scholar-notes";

export async function POST(request: Request) {
  const claudeGuard = requireClaudeKey();
  if (claudeGuard) return claudeGuard;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { surahNum, ayahNum, translation } = body;

    if (
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof translation !== "string"
    ) {
      return jsonError("Invalid request body", 400);
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const notes = await getScholarNotes(surahNum, ayahNum, translation);
    return NextResponse.json({ notes });
  } catch (error) {
    return handleRouteError(error, "Failed to fetch scholar notes");
  }
}
