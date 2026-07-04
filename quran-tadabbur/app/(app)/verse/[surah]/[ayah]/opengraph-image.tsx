import { ImageResponse } from "next/og";
import { getAyah, getAllSurahs } from "@/lib/alquran";

export const runtime = "edge";
export const alt = "Quran verse — Tadabbur";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage({
  params,
}: {
  params: { surah: string; ayah: string };
}) {
  const surahNum = parseInt(params.surah, 10);
  const ayahNum = parseInt(params.ayah, 10);

  if (isNaN(surahNum) || isNaN(ayahNum)) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#1B2A4A",
            color: "#F5F0E8",
            fontSize: 48,
          }}
        >
          Tadabbur
        </div>
      ),
      { ...size }
    );
  }

  const [ayah, surahs] = await Promise.all([
    getAyah(surahNum, ayahNum).catch(() => null),
    getAllSurahs().catch(() => []),
  ]);

  const surah = surahs.find((s) => s.number === surahNum);
  const surahName = surah?.englishName ?? `Surah ${surahNum}`;
  const arabic = ayah?.text ?? "";
  const translation =
    ayah?.translation?.slice(0, 220) ?? "Deep Quran reflection";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(135deg, #1B2A4A 0%, #243656 100%)",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 24,
            flex: 1,
            justifyContent: "center",
          }}
        >
          <p style={{ color: "#C9A84C", fontSize: 28, margin: 0 }}>
            {surahName} · {surahNum}:{ayahNum}
          </p>
          <p
            style={{
              color: "#F5F0E8",
              fontSize: 42,
              lineHeight: 1.6,
              textAlign: "right",
              margin: 0,
            }}
          >
            {arabic.slice(0, 180)}
            {arabic.length > 180 ? "…" : ""}
          </p>
          <p
            style={{
              color: "#C9A84C",
              fontSize: 24,
              lineHeight: 1.5,
              margin: 0,
            }}
          >
            {translation}
            {ayah && ayah.translation.length > 220 ? "…" : ""}
          </p>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
            color: "rgba(245,240,232,0.5)",
            fontSize: 22,
          }}
        >
          <span>Tadabbur</span>
          <span>@VisionWithIfra</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
