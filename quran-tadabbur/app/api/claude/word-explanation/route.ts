import { createWordExplanationStream } from "@/lib/claude";
import { handleRouteError, jsonError, requireAuth } from "@/lib/api/auth";
import {
  claudeRateLimitPlainResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";
import { createTextStream, iterateAnthropicText, streamResponse } from "@/lib/api/stream";
import {
  getCachedWordExplanation,
  saveWordExplanation,
} from "@/lib/supabase/queries";

export const maxDuration = 60;

const ENDPOINT = "word-explanation";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { word, surahNum, ayahNum, context } = body;

    if (
      typeof word !== "string" ||
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof context !== "string"
    ) {
      return jsonError(
        "Invalid request body: word, surahNum, ayahNum, and context are required",
        400
      );
    }

    if (!word.trim()) {
      return jsonError("Word cannot be empty", 400);
    }

    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) {
      return jsonError("Invalid surah or ayah number", 400);
    }

    const cached = await getCachedWordExplanation(supabase, word, surahNum, ayahNum);
    if (cached) {
      return streamResponse(createTextStream(cached), { "X-Cache": "HIT" });
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitPlainResponse(quota);
    }

    const anthropicStream = createWordExplanationStream(word, surahNum, ayahNum, context);

    const textStream = createTextStream(iterateAnthropicText(anthropicStream), async (fullText) => {
      if (fullText.trim()) {
        await saveWordExplanation(supabase, word, surahNum, ayahNum, fullText);
      }
    });

    return streamResponse(textStream, { "X-Cache": "MISS" });
  } catch (error) {
    return handleRouteError(error, "Failed to stream word explanation");
  }
}
