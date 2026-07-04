import { format } from "date-fns";
import type { TadabburNote, TadabburTag } from "@/types";

export type SurahNameInfo = {
  english: string;
  arabic: string;
  ayahCount: number;
};

export function exportJournalAsPdf(
  notes: TadabburNote[],
  surahNames: Record<number, SurahNameInfo>
): void {
  const rows = notes
    .map((note) => {
      const surah = surahNames[note.surah_num]?.english ?? `Surah ${note.surah_num}`;
      const date = format(new Date(note.created_at), "MMM d, yyyy");
      return `
        <article style="margin-bottom:24px;padding-bottom:24px;border-bottom:1px solid #e8e0d4;">
          <h2 style="color:#C9A84C;font-size:14px;margin:0 0 8px;">
            ${surah} ${note.surah_num}:${note.ayah_num} · ${date}
          </h2>
          <p style="font-size:11px;color:#666;text-transform:uppercase;margin:0 0 8px;">${note.tag}${note.is_shared ? " · Shared" : ""}</p>
          <p style="font-size:14px;line-height:1.6;color:#1B2A4A;margin:0;">${escapeHtml(note.content)}</p>
          ${note.claude_response ? `<p style="font-size:13px;line-height:1.5;color:#555;margin:12px 0 0;padding:12px;background:#faf7f2;border-left:3px solid #C9A84C;"><strong>Claude's insight:</strong><br/>${escapeHtml(note.claude_response)}</p>` : ""}
        </article>`;
    })
    .join("");

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>My Tadabbur Journal</title>
  <style>
    body { font-family: Georgia, serif; max-width: 720px; margin: 40px auto; padding: 0 24px; color: #1B2A4A; }
    h1 { color: #1B2A4A; border-bottom: 2px solid #C9A84C; padding-bottom: 12px; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <h1>📖 My Tadabbur Journal</h1>
  <p style="color:#666;font-size:13px;">Exported ${format(new Date(), "MMMM d, yyyy")} · ${notes.length} reflection${notes.length === 1 ? "" : "s"}</p>
  ${rows || "<p>No reflections yet.</p>"}
</body>
</html>`;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const JOURNAL_TAG_FILTERS: { id: "all" | TadabburTag; label: string }[] = [
  { id: "all", label: "All" },
  { id: "lesson", label: "Lesson" },
  { id: "question", label: "Question" },
  { id: "action", label: "Action" },
  { id: "gratitude", label: "Gratitude" },
  { id: "dua", label: "Dua" },
];

export type JournalSort = "newest" | "oldest" | "surah" | "tag";
export type JournalPrivacyFilter = "all" | "shared" | "private";
