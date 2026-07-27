import { createTadabburResponseStream } from "@/lib/claude";
import { handleRouteError, jsonError, requireAuth, requireClaudeKey } from "@/lib/api/auth";
import {
  claudeRateLimitPlainResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";
import { sanitizeForClaude, MAX_NOTE_LENGTH } from "@/lib/sanitize";

const ENDPOINT = "tadabbur-stream";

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
      return jsonError("Invalid request body", 400);
    }

    if (!userNote.trim()) {
      return jsonError("Reflection cannot be empty", 400);
    }

    if (userNote.length > MAX_NOTE_LENGTH) {
      return jsonError(`Reflection must be ${MAX_NOTE_LENGTH} characters or fewer`, 400);
    }

    const claudeNote = sanitizeForClaude(userNote);

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitPlainResponse(quota);
    }

    const stream = createTadabburResponseStream(
      surahNum,
      ayahNum,
      translation,
      claudeNote,
      typeof noteLanguage === "string" ? noteLanguage : undefined
    );
    const encoder = new TextEncoder();

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const event of stream) {
            if (
              event.type === "content_block_delta" &&
              event.delta.type === "text_delta"
            ) {
              controller.enqueue(encoder.encode(event.delta.text));
            }
          }
          controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
      },
    });
  } catch (error) {
    return handleRouteError(error, "Failed to stream tadabbur response");
  }
}
