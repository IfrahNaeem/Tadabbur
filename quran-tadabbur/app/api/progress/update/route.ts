import { NextResponse } from "next/server";
import { handleRouteError, jsonError, requireAuth } from "@/lib/api/auth";
import { getProgress, markVerseRead } from "@/lib/supabase/queries";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  const { supabase, user } = auth.ctx;

  try {
    const body = await request.json();
    const { surahNum, ayahNum } = body;

    if (typeof surahNum !== "number" || typeof ayahNum !== "number") {
      return jsonError("Invalid request body: surahNum and ayahNum are required", 400);
    }

    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) {
      return jsonError("Invalid surah or ayah number", 400);
    }

    await markVerseRead(supabase, user.id, surahNum, ayahNum);
    const progress = await getProgress(supabase, user.id);

    return NextResponse.json({
      success: true,
      surahNum,
      ayahNum,
      progress,
    });
  } catch (error) {
    return handleRouteError(error, "Failed to update reading progress");
  }
}
