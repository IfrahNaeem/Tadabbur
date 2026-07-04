import { ImageResponse } from "next/og";

export type ShareCardFormat = "square" | "story";

export type ShareCardInput = {
  surahNum: number;
  ayahNum: number;
  arabic: string;
  translation: string;
  /** English surah name */
  surahName: string;
  /** Arabic surah name — falls back to surahName when omitted */
  surahNameArabic?: string;
};

const NAVY = "#1B2A4A";
const CREAM = "#F5F0E8";
const GOLD = "#C9A84C";

const INTER_URLS = [
  "https://fonts.gstatic.com/s/inter/v20/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfMZg.ttf",
  "https://fonts.gstatic.com/s/inter/v18/UcCO3FwrK3iLTeHuS_nVMrMxCp50SjIw2boKoduKmMEVuLyfAZ9hjp-Ek-_EeA.woff",
];
const BEIRUTI_URLS = [
  "https://fonts.gstatic.com/s/beiruti/v5/JTUIjIU69Cmr9FGcYgRFEb7cdQn2-9a95wuj.ttf",
];

const fontsCache = new Map<
  string,
  Promise<{ arabic: ArrayBuffer; inter: ArrayBuffer }>
>();

function resolveOrigin(origin?: string): string {
  return origin ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
}

async function fetchFont(urls: string[], label: string): Promise<ArrayBuffer> {
  for (const url of urls) {
    try {
      const res = await fetch(url, { cache: "force-cache" });
      if (res.ok) return res.arrayBuffer();
    } catch {
      // try next URL
    }
  }
  throw new Error(`Failed to load ${label} font`);
}

async function loadFonts(origin?: string) {
  const base = resolveOrigin(origin);
  let promise = fontsCache.get(base);
  if (!promise) {
    promise = Promise.all([
      fetchFont(
        [`${base}/fonts/beiruti-400.ttf`, ...BEIRUTI_URLS],
        "Arabic"
      ),
      fetchFont([`${base}/fonts/inter-400.ttf`, ...INTER_URLS], "Inter"),
    ]).then(([arabic, inter]) => ({ arabic, inter }));
    fontsCache.set(base, promise);
  }
  return promise;
}

function truncateWords(text: string, maxWords: number): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");
  return `${words.slice(0, maxWords).join(" ")}…`;
}

function GoldLine({ width = 120 }: { width?: number }) {
  return (
    <div
      style={{
        width,
        height: 2,
        background: GOLD,
        opacity: 0.85,
      }}
    />
  );
}

function CrescentIcon() {
  return (
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
      <path
        d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"
        fill={GOLD}
      />
    </svg>
  );
}

export async function createShareCardImageResponse(
  input: ShareCardInput,
  format: ShareCardFormat = "square",
  origin?: string
): Promise<ImageResponse> {
  const fonts = await loadFonts(origin);
  const isStory = format === "story";
  const width = 1080;
  const height = isStory ? 1920 : 1080;
  const padX = 80;
  const padTop = isStory ? 120 : 72;
  const padBottom = isStory ? 96 : 72;
  const gap = isStory ? 28 : 20;

  const surahNameArabic = input.surahNameArabic ?? input.surahName;
  const arabicVerse = truncateWords(input.arabic, isStory ? 30 : 22);
  const translation = truncateWords(input.translation, isStory ? 54 : 42);
  const reference = `Surah ${input.surahName} ${input.surahNum}:${input.ayahNum}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          background: NAVY,
          padding: `${padTop}px ${padX}px ${padBottom}px`,
          fontFamily: "Inter",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            flex: 1,
            justifyContent: isStory ? "center" : "flex-start",
            width: "100%",
            gap,
          }}
        >
          <CrescentIcon />

          <p
            style={{
              margin: 0,
              color: CREAM,
              fontSize: 28,
              fontFamily: "Beiruti",
              textAlign: "center",
              lineHeight: 1.4,
            }}
          >
            {surahNameArabic}
          </p>

          <p
            style={{
              margin: 0,
              color: GOLD,
              fontSize: 16,
              textAlign: "center",
              lineHeight: 1.3,
            }}
          >
            {input.surahName}
          </p>

          <GoldLine width={isStory ? 160 : 120} />

          <p
            style={{
              margin: 0,
              color: CREAM,
              fontSize: 24,
              fontFamily: "Beiruti",
              textAlign: "center",
              lineHeight: 1.65,
              maxWidth: 920,
              direction: "rtl",
            }}
          >
            {arabicVerse}
          </p>

          <p
            style={{
              margin: 0,
              color: CREAM,
              fontSize: 14,
              textAlign: "center",
              lineHeight: 1.55,
              maxWidth: 860,
              opacity: 0.8,
            }}
          >
            {translation}
          </p>

          <p
            style={{
              margin: 0,
              color: GOLD,
              fontSize: 13,
              textAlign: "center",
              letterSpacing: 0.3,
            }}
          >
            {reference}
          </p>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: "100%",
            gap: 16,
            marginTop: isStory ? 32 : 16,
          }}
        >
          <GoldLine width={isStory ? 200 : 160} />
          <p
            style={{
              margin: 0,
              color: CREAM,
              fontSize: 14,
              opacity: 0.75,
              textAlign: "center",
            }}
          >
            @VisionWithIfra
          </p>
        </div>
      </div>
    ),
    {
      width,
      height,
      fonts: [
        {
          name: "Beiruti",
          data: fonts.arabic,
          weight: 400,
          style: "normal",
        },
        {
          name: "Inter",
          data: fonts.inter,
          weight: 400,
          style: "normal",
        },
      ],
    }
  );
}
