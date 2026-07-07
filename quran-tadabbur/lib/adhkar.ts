export type AdhkarTab = "morning" | "evening";

export type AdhkarDisplayOptions = {
  arabic: boolean;
  translation: boolean;
  urdu: boolean;
  audio: boolean;
};

const DISPLAY_OPTIONS_KEY = "adhkar-display-options";

export const DEFAULT_DISPLAY_OPTIONS: AdhkarDisplayOptions = {
  arabic: true,
  translation: true,
  urdu: true,
  audio: false,
};

export function getDefaultAdhkarTab(now = new Date()): AdhkarTab {
  const hour = now.getHours();
  return hour >= 4 && hour < 12 ? "morning" : "evening";
}

export function formatAdhkarDate(now = new Date()): string {
  return now.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

export function loadDisplayOptions(): AdhkarDisplayOptions {
  if (typeof window === "undefined") return DEFAULT_DISPLAY_OPTIONS;
  try {
    const raw = localStorage.getItem(DISPLAY_OPTIONS_KEY);
    if (raw) return { ...DEFAULT_DISPLAY_OPTIONS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULT_DISPLAY_OPTIONS;
}

export function saveDisplayOptions(options: AdhkarDisplayOptions): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(DISPLAY_OPTIONS_KEY, JSON.stringify(options));
}

export async function showAdhkarCelebration(): Promise<void> {
  if (typeof window === "undefined") return;
  const confetti = (await import("canvas-confetti")).default;
  const burst = () =>
    confetti({
      particleCount: 80,
      spread: 60,
      colors: ["#C9A84C", "#E8C97A", "#1B2A4A", "#F5F0E8"],
      origin: { y: 0.55 },
    });

  burst();
  setTimeout(burst, 200);
  setTimeout(burst, 400);
}

export function categoryLabel(tab: AdhkarTab): string {
  return tab === "morning" ? "Morning Adhkar" : "Evening Adhkar";
}

export function categoryStatusText(
  tab: AdhkarTab,
  completed: number,
  total: number,
  done: boolean
): string {
  if (done) return `${tab === "morning" ? "Morning" : "Evening"}: ✅ Complete`;
  if (completed === 0) return `${tab === "morning" ? "Morning" : "Evening"}: ○ Not started`;
  return `${tab === "morning" ? "Morning" : "Evening"}: ${completed}/${total} completed`;
}
