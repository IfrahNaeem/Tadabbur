import { NextResponse } from "next/server";
import { getSurah } from "@/lib/alquran";
import {
  createShareCardImageResponse,
  type ShareCardFormat,
} from "@/lib/shareCardImage";
import { requireAuth, jsonError } from "@/lib/api/auth";

export const runtime = "edge";

const MAX_TEXT_LEN = 1000;

function isValidFormat(value: unknown): value is ShareCardFormat {
  return value === "square" || value === "story";
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const {
      surahNum,
      ayahNum,
      arabic,
      translation,
      surahName,
      surahNameArabic,
      format = "square",
    } = body;

    if (
      typeof surahNum !== "number" ||
      typeof ayahNum !== "number" ||
      typeof arabic !== "string" ||
      typeof translation !== "string" ||
      typeof surahName !== "string"
    ) {
      return jsonError(
        "Invalid request body: surahNum, ayahNum, arabic, translation, and surahName are required",
        400
      );
    }

    if (!isValidFormat(format)) {
      return jsonError('Invalid format: use "square" or "story"', 400);
    }

    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) {
      return jsonError("Invalid surah or ayah number", 400);
    }

    if (!arabic.trim() || !translation.trim() || !surahName.trim()) {
      return jsonError("Verse text and surah name cannot be empty", 400);
    }

    // Enforce length caps to prevent oversized image generation
    const safeArabic = arabic.trim().slice(0, MAX_TEXT_LEN);
    const safeTranslation = translation.trim().slice(0, MAX_TEXT_LEN);
    const safeSurahName = surahName.trim().slice(0, 100);

    let resolvedArabicName =
      typeof surahNameArabic === "string" && surahNameArabic.trim()
        ? surahNameArabic.trim().slice(0, 100)
        : undefined;

    if (!resolvedArabicName) {
      try {
        const surah = await getSurah(surahNum);
        resolvedArabicName = surah.name;
      } catch {
        resolvedArabicName = safeSurahName;
      }
    }

    const origin = new URL(request.url).origin;

    const imageResponse = await createShareCardImageResponse(
      {
        surahNum,
        ayahNum,
        arabic: safeArabic,
        translation: safeTranslation,
        surahName: safeSurahName,
        surahNameArabic: resolvedArabicName,
      },
      format,
      origin
    );

    const buffer = await imageResponse.arrayBuffer();
    const filename = `tadabbur-${surahNum}-${ayahNum}-${format}.png`;

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `inline; filename="${filename}"`,
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return jsonError("Failed to generate share card", 500);
  }
}
