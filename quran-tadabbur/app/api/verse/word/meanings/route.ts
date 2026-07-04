import { NextResponse } from "next/server";
import { getWordMeanings } from "@/lib/claude";
import { handleRouteError, jsonError, requireAuth } from "@/lib/api/auth";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";
import {
  getCachedWordMeanings,
  saveWordMeanings,
} from "@/lib/supabase/queries";

export const maxDuration = 60;

const ENDPOINT = "word-meanings";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { word, surahNum, ayahNum, context, transliteration, skipCache } = body;

    if (
      typeof word !== "string" ||
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof context !== "string"
    ) {
      return jsonError("Invalid request body", 400);
    }

    if (!skipCache) {
      const cached = await getCachedWordMeanings(supabase, word, surahNum, ayahNum);
      if (
        cached &&
        cached.root_meaning !== "Analysis unavailable" &&
        cached.all_english_meanings[0] !== "Meaning temporarily unavailable"
      ) {
        return NextResponse.json({ meanings: cached, cached: true });
      }
    } else {
      await supabase
        .from("word_meanings")
        .delete()
        .eq("word", word)
        .eq("surah_num", surahNum)
        .eq("ayah_num", ayahNum);
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const meanings = await getWordMeanings(
      word,
      surahNum,
      ayahNum,
      context,
      typeof transliteration === "string" ? transliteration : ""
    );

    const isFallback =
      meanings.root_meaning === "Analysis unavailable" ||
      meanings.all_english_meanings[0] === "Meaning temporarily unavailable";

    if (isFallback) {
      return jsonError("Word analysis could not be completed. Please try again.", 502);
    }

    try {
      await saveWordMeanings(supabase, word, surahNum, ayahNum, meanings);
    } catch {
      // Cache write is best-effort (table may not exist yet)
    }

    return NextResponse.json({ meanings, cached: false });
  } catch (error) {
    return handleRouteError(error, "Failed to fetch word meanings");
  }
}
