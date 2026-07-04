import { NextResponse } from "next/server";
import { searchArabicWord } from "@/lib/alquran";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { word, surahNum, ayahNum, limit = 5 } = body;

    if (typeof word !== "string" || !word.trim()) {
      return NextResponse.json({ error: "Invalid word" }, { status: 400 });
    }

    const exclude =
      typeof surahNum === "number" && typeof ayahNum === "number"
        ? { surah: surahNum, ayah: ayahNum }
        : undefined;

    const matches = await searchArabicWord(
      word,
      typeof limit === "number" ? limit : 5,
      exclude
    );

    return NextResponse.json({ matches });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to search occurrences";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
