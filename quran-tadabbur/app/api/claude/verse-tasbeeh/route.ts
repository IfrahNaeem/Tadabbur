import { NextResponse } from "next/server";
import { getVerseTasbeehSuggestion } from "@/lib/claude";
import {
  handleRouteError,
  jsonError,
  requireAuth,
  requireClaudeKey,
} from "@/lib/api/auth";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";

export const maxDuration = 60;

const ENDPOINT = "verse-tasbeeh";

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
      return jsonError("Invalid request body: surahNum, ayahNum, and translation are required", 400);
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const suggestion = await getVerseTasbeehSuggestion(surahNum, ayahNum, translation);

    return NextResponse.json({
      ...suggestion,
      surah_num: surahNum,
      ayah_num: ayahNum,
    });
  } catch (error) {
    return handleRouteError(error, "Failed to generate verse tasbeeh");
  }
}
