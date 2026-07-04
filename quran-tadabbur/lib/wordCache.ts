import type { WordMeaningsData } from "@/lib/wordMeanings";

const CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000;

type CachedEntry = {
  data: WordMeaningsData;
  timestamp: number;
};

export function wordCacheKey(word: string, surahNum: number, ayahNum: number): string {
  return `word_${word}_${surahNum}_${ayahNum}`;
}

export function readWordCacheLocal(key: string): WordMeaningsData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const cached = JSON.parse(raw) as CachedEntry;
    if (Date.now() - cached.timestamp >= CACHE_TTL_MS) {
      localStorage.removeItem(key);
      return null;
    }
    return cached.data;
  } catch {
    return null;
  }
}

export function writeWordCacheLocal(key: string, data: WordMeaningsData): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      key,
      JSON.stringify({ data, timestamp: Date.now() } satisfies CachedEntry)
    );
  } catch {
    // Quota exceeded — ignore
  }
}
