import { NextResponse } from "next/server";
import { getCrossReferences } from "@/lib/claude";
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
import {
  getCachedCrossReferences,
  saveCrossReferences,
} from "@/lib/supabase/queries";
import type { CrossReferenceInsert } from "@/types";

const ENDPOINT = "cross-references";

export async function POST(request: Request) {
  const claudeGuard = requireClaudeKey();
  if (claudeGuard) return claudeGuard;

  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { surahNum, ayahNum, ayahText, translation } = body;

    if (
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof ayahText !== "string" ||
      typeof translation !== "string"
    ) {
      return jsonError(
        "Invalid request body: surahNum, ayahNum, ayahText, and translation are required",
        400
      );
    }

    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) {
      return jsonError("Invalid surah or ayah number", 400);
    }

    const cached = await getCachedCrossReferences(supabase, surahNum, ayahNum);
    if (cached.length > 0) {
      return NextResponse.json(cached);
    }

    const quota = await reserveClaudeQuota(supabase, user.id, ENDPOINT);
    if (!quota.allowed) {
      return claudeRateLimitResponse(quota);
    }

    const generated = await getCrossReferences(
      surahNum,
      ayahNum,
      ayahText,
      translation
    );

    const rows: CrossReferenceInsert[] = generated.map((ref) => ({
      source_surah: ref.source_surah,
      source_ayah: ref.source_ayah,
      related_surah: ref.related_surah,
      related_ayah: ref.related_ayah,
      concept: ref.concept,
      explanation: ref.explanation,
      connection_type: ref.connection_type,
    }));

    const saved = await saveCrossReferences(supabase, rows);

    return NextResponse.json(saved);
  } catch (error) {
    return handleRouteError(error, "Failed to fetch cross-references");
  }
}
