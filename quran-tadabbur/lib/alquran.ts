import type { Ayah, RevelationType, Surah } from "@/types";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const ALQURAN_BASE_URL = "https://api.alquran.cloud/v1";

const EDITION_ARABIC = "quran-uthmani";
const EDITION_ENGLISH = "en.sahih";
const EDITION_URDU = "ur.maududi";
const EDITION_AUDIO = "ar.alafasy";
const EDITIONS_TRIPLE = `${EDITION_ARABIC},${EDITION_ENGLISH},${EDITION_URDU}`;

export const URDU_EDITION = {
  id: EDITION_URDU,
  label: "Maulana Maududi (Tafheem-ul-Quran)",
  author: "Maulana Abul Ala Maududi",
} as const;

export const TRANSLATION_EDITIONS = {
  sahih: { id: "en.sahih", label: "Sahih International" },
  pickthall: { id: "en.pickthall", label: "Pickthall" },
  yusufali: { id: "en.yusufali", label: "Yusuf Ali" },
} as const;

export type TranslationEditionKey = keyof typeof TRANSLATION_EDITIONS;

// ---------------------------------------------------------------------------
// Library-specific types
// ---------------------------------------------------------------------------

export type SurahWithAyahs = Surah & {
  ayahs: Ayah[];
};

export type QuranSearchMatch = {
  surah: number;
  ayah: number;
  text: string;
  surahName: string;
  englishName: string;
};

export type QuranSearchResult = QuranSearchMatch & {
  arabicText: string;
  englishText: string;
  urduText: string;
};

export type SearchLanguage = "english" | "urdu";

export type JuzData = {
  number: number;
  ayahs: Ayah[];
};

export type AlQuranCacheStats = {
  cached: number;
  pending: number;
  loading: number;
};

/** Raw ayah shape returned by AlQuran Cloud */
interface ApiAyah {
  number: number;
  text: string;
  numberInSurah: number;
  juz?: number;
  surah?: number;
  audio?: string;
  edition?: { identifier: string; language: string; name: string; type: string };
}

/** Raw surah metadata from API list endpoint */
interface ApiSurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs?: ApiAyah[];
}

interface ApiResponse<T> {
  code: number;
  status: string;
  data: T;
}

interface ApiSearchMatch {
  number: number;
  text: string;
  numberInSurah: number;
  surah: {
    number: number;
    name: string;
    englishName: string;
    englishNameTranslation: string;
    revelationType: string;
    numberOfAyahs: number;
  };
  edition?: { identifier: string; language: string; name: string; type: string };
}

interface ApiJuz {
  number: number;
  ayahs: ApiAyah[];
}

// ---------------------------------------------------------------------------
// Errors
// ---------------------------------------------------------------------------

export class AlQuranError extends Error {
  constructor(
    message: string,
    public readonly statusCode?: number,
    public readonly endpoint?: string
  ) {
    super(message);
    this.name = "AlQuranError";
  }
}

// ---------------------------------------------------------------------------
// In-memory cache & loading state
// ---------------------------------------------------------------------------

const cache = new Map<string, unknown>();
const pending = new Map<string, Promise<unknown>>();
const loadingKeys = new Set<string>();

function cacheKey(parts: (string | number)[]): string {
  return parts.join(":");
}

function isLoading(key: string): boolean {
  return loadingKeys.has(key);
}

/** Returns true if any request is in flight, or a specific cache key is loading */
export function isAlQuranLoading(key?: string): boolean {
  if (key) return isLoading(key);
  return loadingKeys.size > 0;
}

/** Returns all cache keys currently being fetched */
export function getAlQuranLoadingKeys(): string[] {
  return Array.from(loadingKeys);
}

/** Snapshot of cache usage */
export function getAlQuranCacheStats(): AlQuranCacheStats {
  return {
    cached: cache.size,
    pending: pending.size,
    loading: loadingKeys.size,
  };
}

/** Clear all cached data (useful for testing or forced refresh) */
export function clearAlQuranCache(): void {
  cache.clear();
  pending.clear();
  loadingKeys.clear();
}

async function fetchWithCache<T>(key: string, fetcher: () => Promise<T>): Promise<T> {
  const cached = cache.get(key);
  if (cached !== undefined) {
    return cached as T;
  }

  const inflight = pending.get(key);
  if (inflight) {
    return inflight as Promise<T>;
  }

  loadingKeys.add(key);

  const promise = (async () => {
    try {
      const result = await fetcher();
      cache.set(key, result);
      return result;
    } finally {
      pending.delete(key);
      loadingKeys.delete(key);
    }
  })();

  pending.set(key, promise);
  return promise as Promise<T>;
}

async function apiFetch<T>(endpoint: string): Promise<T> {
  const url = `${ALQURAN_BASE_URL}${endpoint}`;

  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
    });

    if (!res.ok) {
      throw new AlQuranError(
        `AlQuran API request failed: ${res.status} ${res.statusText}`,
        res.status,
        endpoint
      );
    }

    const json = (await res.json()) as ApiResponse<T>;

    if (json.code !== 200) {
      throw new AlQuranError(
        `AlQuran API returned error: ${json.status}`,
        json.code,
        endpoint
      );
    }

    return json.data;
  } catch (error) {
    if (error instanceof AlQuranError) throw error;

    throw new AlQuranError(
      error instanceof Error ? error.message : "Unknown AlQuran API error",
      undefined,
      endpoint
    );
  }
}

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------

function assertSurahNumber(number: number): void {
  if (!Number.isInteger(number) || number < 1 || number > 114) {
    throw new AlQuranError(`Invalid surah number: ${number}. Must be between 1 and 114.`);
  }
}

function assertAyahNumber(ayah: number): void {
  if (!Number.isInteger(ayah) || ayah < 1) {
    throw new AlQuranError(`Invalid ayah number: ${ayah}. Must be a positive integer.`);
  }
}

function assertJuzNumber(number: number): void {
  if (!Number.isInteger(number) || number < 1 || number > 30) {
    throw new AlQuranError(`Invalid juz number: ${number}. Must be between 1 and 30.`);
  }
}

function mapSurahMeta(raw: ApiSurahMeta): Surah {
  return {
    number: raw.number,
    name: raw.name,
    englishName: raw.englishName,
    englishNameTranslation: raw.englishNameTranslation,
    numberOfAyahs: raw.numberOfAyahs,
    revelationType: raw.revelationType as RevelationType,
  };
}

function buildAudioUrl(globalAyahNumber: number): string {
  return `https://cdn.islamic.network/quran/audio/128/${EDITION_AUDIO}/${globalAyahNumber}.mp3`;
}

function mapToAyah(
  arabic: ApiAyah,
  english: { text: string },
  urdu: { text: string },
  surahNumber: number,
  audioOverride?: string
): Ayah {
  return {
    number: arabic.number,
    text: arabic.text,
    translation: english.text,
    urdu_translation: urdu.text,
    urdu_font: "Noto Nastaliq Urdu",
    transliteration: "",
    numberInSurah: arabic.numberInSurah,
    juz: arabic.juz ?? 1,
    surah: surahNumber,
    audio: audioOverride ?? arabic.audio ?? buildAudioUrl(arabic.number),
  };
}

function mergeSurahEditions(
  arabicEdition: ApiSurahMeta,
  englishEdition: ApiSurahMeta,
  urduEdition: ApiSurahMeta
): SurahWithAyahs {
  const meta = mapSurahMeta(arabicEdition);
  const englishAyahs = englishEdition.ayahs ?? [];
  const urduAyahs = urduEdition.ayahs ?? [];

  const ayahs = (arabicEdition.ayahs ?? []).map((arabicAyah, index) =>
    mapToAyah(
      arabicAyah,
      englishAyahs[index] ?? { text: "" },
      urduAyahs[index] ?? { text: "" },
      meta.number
    )
  );

  return { ...meta, ayahs };
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Fetches all 114 Surahs. Result is cached in memory for the session.
 */
export async function getAllSurahs(): Promise<Surah[]> {
  const key = cacheKey(["surahs"]);

  return fetchWithCache(key, async () => {
    const data = await apiFetch<ApiSurahMeta[]>("/surah");
    return data.map(mapSurahMeta);
  });
}

/**
 * Fetches a complete Surah with Arabic, English (Sahih), and Urdu (Maududi) ayahs.
 */
export async function getSurah(number: number): Promise<SurahWithAyahs> {
  assertSurahNumber(number);
  const key = cacheKey(["surah", number, "v2"]);

  return fetchWithCache(key, async () => {
    const data = await apiFetch<ApiSurahMeta[]>(
      `/surah/${number}/editions/${EDITIONS_TRIPLE}`
    );

    if (!Array.isArray(data) || data.length < 3) {
      throw new AlQuranError(`Unexpected response when fetching surah ${number}`);
    }

    const [arabicEdition, englishEdition, urduEdition] = data;
    return mergeSurahEditions(arabicEdition, englishEdition, urduEdition);
  });
}

/**
 * Fetches a single Ayah translation for a specific English edition.
 */
export async function getAyahTranslation(
  surah: number,
  ayah: number,
  editionKey: TranslationEditionKey = "sahih"
): Promise<string> {
  assertSurahNumber(surah);
  assertAyahNumber(ayah);
  const edition = TRANSLATION_EDITIONS[editionKey].id;
  const key = cacheKey(["ayah-translation", surah, ayah, edition]);

  return fetchWithCache(key, async () => {
    const data = await apiFetch<ApiAyah>(
      `/ayah/${surah}:${ayah}/${edition}`
    );
    return data.text;
  });
}

/**
 * Fetches transliteration text for an ayah (when available).
 */
export async function getAyahTransliteration(
  surah: number,
  ayah: number
): Promise<string> {
  assertSurahNumber(surah);
  assertAyahNumber(ayah);
  const key = cacheKey(["ayah-transliteration", surah, ayah]);

  return fetchWithCache(key, async () => {
    try {
      const data = await apiFetch<ApiAyah>(
        `/ayah/${surah}:${ayah}/en.transliteration`
      );
      return data.text;
    } catch {
      return "";
    }
  });
}

/**
 * Fetches a single Ayah with Arabic, English (Sahih), and Urdu (Maududi) text.
 */
export async function getAyah(surah: number, ayah: number): Promise<Ayah> {
  assertSurahNumber(surah);
  assertAyahNumber(ayah);
  const key = cacheKey(["ayah", surah, ayah, "v2"]);

  return fetchWithCache(key, async () => {
    const data = await apiFetch<ApiAyah[]>(
      `/ayah/${surah}:${ayah}/editions/${EDITIONS_TRIPLE}`
    );

    if (!Array.isArray(data) || data.length < 3) {
      throw new AlQuranError(`Unexpected response when fetching ayah ${surah}:${ayah}`);
    }

    const [arabic, english, urdu] = data;
    const audioUrl = await getAyahAudio(surah, ayah).catch(() => buildAudioUrl(arabic.number));

    return mapToAyah(arabic, english, urdu, surah, audioUrl);
  });
}

/**
 * Returns the Mishary Rashid al-Afasy audio URL for an Ayah.
 */
export async function getAyahAudio(surah: number, ayah: number): Promise<string> {
  assertSurahNumber(surah);
  assertAyahNumber(ayah);
  const key = cacheKey(["audio", surah, ayah]);

  return fetchWithCache(key, async () => {
    const data = await apiFetch<ApiAyah>(`/ayah/${surah}:${ayah}/${EDITION_AUDIO}`);

    if (data.audio) return data.audio;

    return buildAudioUrl(data.number);
  });
}

/**
 * Searches the Quran in English (Sahih edition).
 */
export async function searchQuran(query: string): Promise<QuranSearchMatch[]> {
  return searchQuranEdition(query, EDITION_ENGLISH, "search-en");
}

/**
 * Searches the Quran in Urdu (Maulana Maududi / Tafheem-ul-Quran).
 */
export async function searchQuranUrdu(query: string): Promise<QuranSearchMatch[]> {
  return searchQuranEdition(query, EDITION_URDU, "search-ur");
}

async function searchQuranEdition(
  query: string,
  edition: string,
  cachePrefix: string
): Promise<QuranSearchMatch[]> {
  const trimmed = query.trim();
  if (!trimmed) {
    throw new AlQuranError("Search query cannot be empty.");
  }

  const key = cacheKey([cachePrefix, trimmed.toLowerCase()]);

  return fetchWithCache(key, async () => {
    const encoded = encodeURIComponent(trimmed);
    const data = await apiFetch<{ count: number; matches: ApiSearchMatch[] }>(
      `/search/${encoded}/all/${edition}`
    );

    return (data.matches ?? []).map((match) => ({
      surah: match.surah.number,
      ayah: match.numberInSurah,
      text: match.text,
      surahName: match.surah.name,
      englishName: match.surah.englishName,
    }));
  });
}

/** Fetch full Arabic, English, and Urdu text for search hits. */
export async function enrichSearchMatches(
  matches: QuranSearchMatch[],
  limit = 30
): Promise<QuranSearchResult[]> {
  const slice = matches.slice(0, limit);

  return Promise.all(
    slice.map(async (match) => {
      try {
        const ayah = await getAyah(match.surah, match.ayah);
        return {
          ...match,
          arabicText: ayah.text,
          englishText: ayah.translation,
          urduText: ayah.urdu_translation,
        };
      } catch {
        return {
          ...match,
          arabicText: "",
          englishText: match.text,
          urduText: match.text,
        };
      }
    })
  );
}

/** Search the Uthmani Arabic text for verses containing a word. */
export async function searchArabicWord(
  word: string,
  limit = 5,
  exclude?: { surah: number; ayah: number }
): Promise<QuranSearchMatch[]> {
  const trimmed = word.trim();
  if (!trimmed) {
    throw new AlQuranError("Search query cannot be empty.");
  }

  const key = cacheKey(["search-ar", trimmed]);

  const matches = await fetchWithCache(key, async () => {
    const encoded = encodeURIComponent(trimmed);
    const data = await apiFetch<{ count: number; matches: ApiSearchMatch[] }>(
      `/search/${encoded}/all/${EDITION_ARABIC}`
    );

    return (data.matches ?? []).map((match) => ({
      surah: match.surah.number,
      ayah: match.numberInSurah,
      text: match.text,
      surahName: match.surah.name,
      englishName: match.surah.englishName,
    }));
  });

  const filtered = exclude
    ? matches.filter((m) => !(m.surah === exclude.surah && m.ayah === exclude.ayah))
    : matches;

  return filtered.slice(0, limit);
}

/**
 * Returns all Ayahs in a Juz (1–30). Arabic text from Uthmani edition.
 */
export async function getJuz(number: number): Promise<JuzData> {
  assertJuzNumber(number);
  const key = cacheKey(["juz", number]);

  return fetchWithCache(key, async () => {
    const data = await apiFetch<ApiJuz>(`/juz/${number}/${EDITION_ARABIC}`);

    const ayahs: Ayah[] = (data.ayahs ?? []).map((raw) => ({
      number: raw.number,
      text: raw.text,
      translation: "",
      urdu_translation: "",
      urdu_font: "Noto Nastaliq Urdu",
      transliteration: "",
      numberInSurah: raw.numberInSurah,
      juz: raw.juz ?? number,
      surah: raw.surah ?? 0,
      audio: raw.audio ?? buildAudioUrl(raw.number),
    }));

    return { number: data.number, ayahs };
  });
}

// ---------------------------------------------------------------------------
// Quran.com CDN — fast per-word data (transliteration, translation)
// ---------------------------------------------------------------------------

const QDC_BASE_URL = "https://api.qurancdn.com/api/qdc";

export type QdcWord = {
  id: number;
  position: number;
  text_uthmani: string;
  text?: string;
  text_imlaei?: string;
  char_type_name?: string;
  location?: string;
  transliteration?: { text: string | null };
  translation?: { text: string };
};

export type WordInstantData = {
  transliteration: string;
  translation: string;
  charType: string;
  role: string;
  root: string;
  wordPosition: number;
};

function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[\u0622\u0623\u0625]/g, "\u0627")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0640/g, "")
    .trim();
}

function inferRoleFromTranslation(translation: string): string {
  const t = translation.trim().toLowerCase();
  if (!t) return "Word";
  if (t.startsWith("in ") || t.startsWith("to ") || t.startsWith("from ")) return "Preposition";
  if (t.startsWith("and ") || t.startsWith("or ") || t.startsWith("but ")) return "Particle";
  if (/\b(he|she|they|you|we|i)\b/.test(t)) return "Verb";
  if (t.startsWith("the ") || t.startsWith("(")) return "Noun";
  if (t.includes("not") || t.includes("no ")) return "Particle";
  return "Word";
}

async function fetchCorpusGrammar(
  surahNum: number,
  ayahNum: number,
  wordPosition1: number
): Promise<{ root: string; role: string } | null> {
  try {
    const location = encodeURIComponent(`(${surahNum}:${ayahNum}:${wordPosition1})`);
    const res = await fetch(
      `https://corpus.quran.com/wordmorphology.jsp?location=${location}`,
      { headers: { Accept: "text/html" } }
    );
    if (!res.ok) return null;

    const html = await res.text();
    const rootMatch = html.match(/triliteral root is [^(]+\(([^)]+)\)/i);
    const root = rootMatch?.[1]?.trim().replace(/\s+/g, " ") ?? "";

    const grammarMatch = html.match(
      /[A-Z]\s+–\s+[^–|]+–\s+([^|<]+)/i
    );
    const role = grammarMatch?.[1]?.trim() ?? "";

    if (!root && !role) return null;
    return { root, role };
  } catch {
    return null;
  }
}

function formatCharTypeRole(charType?: string): string {
  if (!charType || charType === "word") return "Word";
  if (charType === "end") return "Ayah marker";
  return charType.charAt(0).toUpperCase() + charType.slice(1);
}

/** Grammar + word list from Quran.com CDN. */
export async function getWordGrammarData(
  surahNum: number,
  ayahNum: number
): Promise<QdcWord[]> {
  const key = cacheKey(["qdc-grammar", surahNum, ayahNum]);

  return fetchWithCache(key, async () => {
    const url =
      `${QDC_BASE_URL}/verses/by_key/${surahNum}:${ayahNum}` +
      "?words=true&word_fields=text_uthmani,transliteration,translation,text_imlaei,location,char_type_name";

    const res = await fetch(url);
    if (!res.ok) {
      throw new AlQuranError(
        `QDC grammar fetch failed (${res.status})`,
        res.status,
        url
      );
    }

    const json = (await res.json()) as { verse?: { words?: QdcWord[] } };
    return json?.verse?.words ?? [];
  });
}

/** All words in a verse from Quran.com CDN (~200–500ms, free, no key). */
export async function getWordBasicData(
  surahNum: number,
  ayahNum: number
): Promise<QdcWord[]> {
  return getWordGrammarData(surahNum, ayahNum);
}

function findMatchingWord(
  words: QdcWord[],
  wordPosition: number,
  arabicWord?: string
): QdcWord | undefined {
  const contentWords = words.filter((w) => w.char_type_name !== "end");
  const byPosition =
    words.find((w) => w.position === wordPosition + 1) ?? contentWords[wordPosition];

  if (!arabicWord) return byPosition;

  const normalized = normalizeArabic(arabicWord);
  return (
    contentWords.find(
      (w) =>
        normalizeArabic(w.text_uthmani ?? w.text ?? "") === normalized ||
        (w.text_uthmani ?? w.text ?? "").includes(arabicWord)
    ) ?? byPosition
  );
}

/** Instant word slice for WordCard — position is 0-based (matches VerseReader). */
export async function getWordDataInstant(
  surahNum: number,
  ayahNum: number,
  wordPosition: number,
  arabicWord?: string
): Promise<WordInstantData | null> {
  try {
    const words = await getWordGrammarData(surahNum, ayahNum);
    const word = findMatchingWord(words, wordPosition, arabicWord);

    if (!word || word.char_type_name === "end") return null;

    const transliteration = word.transliteration?.text?.trim() ?? "";
    const translation = word.translation?.text?.trim() ?? "";
    const charType = word.char_type_name ?? "word";
    const position1 = word.position;

    const corpus = await fetchCorpusGrammar(surahNum, ayahNum, position1);

    return {
      transliteration,
      translation,
      charType,
      role: corpus?.role || inferRoleFromTranslation(translation) || formatCharTypeRole(charType),
      root: corpus?.root ?? "",
      wordPosition: position1,
    };
  } catch {
    return null;
  }
}

/** Silently warm the in-memory cache for verse word lists. */
export function preloadVerseWords(surahNum: number, ayahNum: number): void {
  void getWordBasicData(surahNum, ayahNum).catch(() => {});
}

// ---------------------------------------------------------------------------
// Backward-compatible aliases (used by existing pages/hooks)
// ---------------------------------------------------------------------------

/** @deprecated Use getAllSurahs */
export const getSurahs = getAllSurahs;

/** @deprecated Use getAyah */
export async function getVerse(surah: number, ayah: number): Promise<Ayah> {
  return getAyah(surah, ayah);
}

/** Returns bilingual ayahs for a surah (delegates to cached getSurah) */
export async function getSurahVerses(number: number): Promise<Ayah[]> {
  const surah = await getSurah(number);
  return surah.ayahs;
}
