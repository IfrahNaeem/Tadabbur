export type VerseShareCardInput = {
  arabicText: string;
  translation: string;
  surahName: string;
  surahNum: number;
  ayahNum: number;
};

const NAVY = "#1B2A4A";
const CREAM = "#F5F0E8";
const GOLD = "#C9A84C";

async function ensureArabicFont(): Promise<void> {
  if (typeof document === "undefined") return;
  try {
    await document.fonts.load('400 32px "Noto Naskh Arabic"');
    await document.fonts.load('600 24px Inter');
  } catch {
    /* fallback to system fonts */
  }
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function wrapArabicLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** Renders a shareable verse card PNG (1080×1080, Instagram-friendly). */
export async function generateVerseShareCard(
  input: VerseShareCardInput
): Promise<Blob> {
  await ensureArabicFont();

  const width = 1080;
  const height = 1080;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.fillStyle = NAVY;
  ctx.fillRect(0, 0, width, height);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "rgba(201, 168, 76, 0.08)");
  gradient.addColorStop(1, "rgba(27, 42, 74, 0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  const pad = 80;
  const contentWidth = width - pad * 2;

  ctx.fillStyle = GOLD;
  ctx.font = '600 28px Inter, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(
    `${input.surahName} · ${input.surahNum}:${input.ayahNum}`,
    width / 2,
    pad + 40
  );

  ctx.fillStyle = CREAM;
  ctx.font = '400 44px "Noto Naskh Arabic", serif';
  ctx.direction = "rtl";
  ctx.textAlign = "center";

  const arabicLines = wrapArabicLines(ctx, input.arabicText, contentWidth);
  let y = height * 0.38;
  for (const line of arabicLines.slice(0, 6)) {
    ctx.fillText(line, width / 2, y);
    y += 64;
  }

  ctx.direction = "ltr";
  ctx.strokeStyle = "rgba(201, 168, 76, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 120, y + 20);
  ctx.lineTo(width / 2 + 120, y + 20);
  ctx.stroke();

  ctx.fillStyle = GOLD;
  ctx.font = '400 26px Inter, sans-serif';
  ctx.textAlign = "center";
  const transLines = wrapText(ctx, input.translation, contentWidth);
  y += 70;
  for (const line of transLines.slice(0, 8)) {
    ctx.fillText(line, width / 2, y);
    y += 36;
  }

  ctx.fillStyle = "rgba(245, 240, 232, 0.45)";
  ctx.font = '500 22px Inter, sans-serif';
  ctx.textAlign = "right";
  ctx.fillText("@VisionWithIfra", width - pad, height - pad);

  ctx.fillStyle = "rgba(245, 240, 232, 0.25)";
  ctx.font = '400 18px Inter, sans-serif';
  ctx.textAlign = "left";
  ctx.fillText("Tadabbur", pad, height - pad);

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("Failed to export image"))),
      "image/png",
      1
    );
  });
}

export async function shareVerseCard(input: VerseShareCardInput): Promise<void> {
  const blob = await generateVerseShareCard(input);
  const file = new File(
    [blob],
    `tadabbur-${input.surahNum}-${input.ayahNum}.png`,
    { type: "image/png" }
  );

  const title = `${input.surahName} ${input.surahNum}:${input.ayahNum}`;

  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({
      title,
      text: "Reflect on this ayah with Tadabbur",
      files: [file],
    });
    return;
  }

  if (navigator.share) {
    const url = `${window.location.origin}/verse/${input.surahNum}/${input.ayahNum}`;
    await navigator.share({ title, text: input.translation.slice(0, 120), url });
    return;
  }

  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  URL.revokeObjectURL(link.href);
}
