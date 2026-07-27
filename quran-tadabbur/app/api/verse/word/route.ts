import { NextResponse } from "next/server";
import { getWordMeanings } from "@/lib/claude";
import { handleRouteError, jsonError, requireAuth, requireClaudeKey } from "@/lib/api/auth";
import { sanitizeWord } from "@/lib/sanitize";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";

const ENDPOINT = "word";

export async function POST(request: Request) {
  const claudeGuard = requireClaudeKey();
  if (claudeGuard) return claudeGuard;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { word, surahNum, ayahNum, context, transliteration } = body;

    if (
      typeof word !== "string" ||
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof context !== "string"
    ) {
      return jsonError("Invalid request body", 400);
    }

    const safeWord = sanitizeWord(word);

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const meanings = await getWordMeanings(
      safeWord,
      surahNum,
      ayahNum,
      context,
      typeof transliteration === "string" ? transliteration : ""
    );
    return NextResponse.json({ meanings });
  } catch (error) {
    return handleRouteError(error, "Failed to fetch word explanation");
  }
}
