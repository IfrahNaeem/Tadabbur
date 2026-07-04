import { NextResponse } from "next/server";
import { getSurah } from "@/lib/alquran";
import {
  createShareCardImageResponse,
  type ShareCardFormat,
} from "@/lib/shareCardImage";

export const runtime = "edge";

function isValidFormat(value: unknown): value is ShareCardFormat {
  return value === "square" || value === "story";
}

export async function POST(request: Request) {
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
      return NextResponse.json(
        {
          error:
            "Invalid request body: surahNum, ayahNum, arabic, translation, and surahName are required",
        },
        { status: 400 }
      );
    }

    if (!isValidFormat(format)) {
      return NextResponse.json(
        { error: 'Invalid format: use "square" or "story"' },
        { status: 400 }
      );
    }

    if (surahNum < 1 || surahNum > 114 || ayahNum < 1) {
      return NextResponse.json({ error: "Invalid surah or ayah number" }, { status: 400 });
    }

    if (!arabic.trim() || !translation.trim() || !surahName.trim()) {
      return NextResponse.json({ error: "Verse text and surah name cannot be empty" }, { status: 400 });
    }

    let resolvedArabicName =
      typeof surahNameArabic === "string" && surahNameArabic.trim()
        ? surahNameArabic.trim()
        : undefined;

    if (!resolvedArabicName) {
      try {
        const surah = await getSurah(surahNum);
        resolvedArabicName = surah.name;
      } catch {
        resolvedArabicName = surahName;
      }
    }

    const origin = new URL(request.url).origin;

    const imageResponse = await createShareCardImageResponse(
      {
        surahNum,
        ayahNum,
        arabic: arabic.trim(),
        translation: translation.trim(),
        surahName: surahName.trim(),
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
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate share card";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
