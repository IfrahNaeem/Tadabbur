import { createTadabburResponseStream } from "@/lib/claude";
import {
  handleRouteError,
  jsonError,
  requireAuth,
  requireClaudeKey,
} from "@/lib/api/auth";
import {
  claudeRateLimitPlainResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";
import { createTextStream, iterateAnthropicText, streamResponse } from "@/lib/api/stream";
import { saveTadabburClaudeResponse } from "@/lib/supabase/queries";
import { sanitizeForClaude, sanitizeUserContent, MAX_NOTE_LENGTH } from "@/lib/sanitize";

const ENDPOINT = "tadabbur-response";

export async function POST(request: Request) {
  const claudeGuard = requireClaudeKey();
  if (claudeGuard) return claudeGuard;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { surahNum, ayahNum, translation, userNote, noteLanguage } = body;

    if (
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof translation !== "string" ||
      typeof userNote !== "string"
    ) {
      return jsonError(
        "Invalid request body: surahNum, ayahNum, translation, and userNote are required",
        400
      );
    }

    if (!userNote.trim()) {
      return jsonError("Reflection cannot be empty", 400);
    }

    if (userNote.length > MAX_NOTE_LENGTH) {
      return jsonError(`Reflection must be ${MAX_NOTE_LENGTH} characters or fewer`, 400);
    }

    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) {
      return jsonError("Invalid surah or ayah number", 400);
    }

    // Sanitize before DB persistence and before sending to Claude
    const cleanNote = sanitizeUserContent(userNote);
    const claudeNote = sanitizeForClaude(userNote);

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitPlainResponse(quota);
    }

    const anthropicStream = createTadabburResponseStream(
      surahNum,
      ayahNum,
      translation,
      claudeNote,
      typeof noteLanguage === "string" ? noteLanguage : undefined
    );

    const textStream = createTextStream(iterateAnthropicText(anthropicStream), async (fullText) => {
      if (fullText.trim()) {
        await saveTadabburClaudeResponse(
          supabase,
          user.id,
          surahNum,
          ayahNum,
          cleanNote,
          fullText
        );
      }
    });

    return streamResponse(textStream);
  } catch (error) {
    return handleRouteError(error, "Failed to stream tadabbur response");
  }
}
