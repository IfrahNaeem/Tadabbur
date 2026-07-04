import { NextResponse } from "next/server";
import { getWordDataInstant } from "@/lib/alquran";
import { jsonError } from "@/lib/api/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const surahNum = Number(url.searchParams.get("surahNum"));
  const ayahNum = Number(url.searchParams.get("ayahNum"));
  const position = Number(url.searchParams.get("position"));
  const word = url.searchParams.get("word") ?? undefined;

  if (
    !Number.isFinite(surahNum) ||
    !Number.isFinite(ayahNum) ||
    !Number.isFinite(position) ||
    surahNum < 1 ||
    ayahNum < 1
  ) {
    return jsonError("Invalid query parameters", 400);
  }

  const data = await getWordDataInstant(surahNum, ayahNum, position, word);
  return NextResponse.json({ data });
}
