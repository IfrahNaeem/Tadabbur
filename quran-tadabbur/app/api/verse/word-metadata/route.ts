import { NextResponse } from "next/server";
import { getWordMetadata } from "@/lib/claude";
import { handleRouteError, jsonError, requireAuth } from "@/lib/api/auth";
import {
  claudeRateLimitResponse,
  reserveClaudeQuota,
} from "@/lib/api/rateLimit";

const ENDPOINT = "word-metadata";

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
      return jsonError("Invalid request body", 400);
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const metadata = await getWordMetadata(word, surahNum, ayahNum, context);
    return NextResponse.json(metadata);
  } catch (error) {
    return handleRouteError(error, "Failed to fetch word metadata");
  }
}
