import Anthropic from "@anthropic-ai/sdk";
import type { CrossReference, CrossReferenceConnectionType, TadabburNote } from "@/types";
import {
  getDefaultWordData,
  type WordFamilyEntry,
  type WordGrammaticalInfo,
  type WordMeaningsData,
  type WordOccurrenceRef,
} from "@/lib/wordMeanings";

export type {
  WordFamilyEntry,
  WordGrammaticalInfo,
  WordMeaningsData,
  WordOccurrenceRef,
} from "@/lib/wordMeanings";
export { getDefaultWordData } from "@/lib/wordMeanings";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const CLAUDE_MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 1000;
const WORD_MEANINGS_MAX_TOKENS = 600;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Cross-reference as returned by Claude (before mapping to DB shape) */
export type ClaudeCrossReferenceItem = {
  surah_num: number;
  ayah_num: number;
  concept: string;
  explanation: string;
  connection_type: CrossReferenceConnectionType;
};

/** Cross-reference with source verse populated — ready for DB insert */
export type CrossReferenceResult = Omit<CrossReference, "id">;

export type WeeklyTadabburReport = {
  summary: string;
  best_insight: string;
  theme: string;
  next_surah: string;
  action_step: string;
};

export class ClaudeError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown
  ) {
    super(message);
    this.name = "ClaudeError";
  }
}

// ---------------------------------------------------------------------------
// Client
// ---------------------------------------------------------------------------

function getAnthropicClient(): Anthropic {
  const apiKey = process.env.ANTHROPIC_API_KEY;

  if (!apiKey || apiKey === "your_anthropic_api_key") {
    throw new ClaudeError(
      "ANTHROPIC_API_KEY is not configured. Add it to .env.local"
    );
  }

  return new Anthropic({ apiKey });
}

function extractText(content: Anthropic.Message): string {
  const block = content.content.find((b) => b.type === "text");
  if (!block || block.type !== "text") {
    throw new ClaudeError("Claude returned no text content");
  }
  return block.text.trim();
}

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

/** Bulletproof JSON parser for Claude responses (markdown fences, extra prose, etc.). */
export function parseClaudeJSON(rawText: string): Record<string, unknown> | null {
  let text = rawText.trim();

  text = text.replace(/^```json\s*/i, "");
  text = text.replace(/^```\s*/i, "");
  text = text.replace(/\s*```$/i, "");
  text = text.trim();

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (firstBrace !== -1 && lastBrace !== -1) {
    text = text.substring(firstBrace, lastBrace + 1);
  }

  const tryParse = (input: string): Record<string, unknown> | null => {
    try {
      const parsed: unknown = JSON.parse(input);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      return parsed as Record<string, unknown>;
    } catch {
      return null;
    }
  };

  const direct = tryParse(text);
  if (direct) return direct;

  let cleaned = text.replace(/,(\s*[}\]])/g, "$1");
  const noTrailingCommas = tryParse(cleaned);
  if (noTrailingCommas) return noTrailingCommas;

  cleaned = cleaned.replace(/'/g, '"');
  const fixedQuotes = tryParse(cleaned);
  if (fixedQuotes) return fixedQuotes;

  console.error("JSON parse failed after cleanup:", text.slice(0, 200));
  return null;
}

function parseJsonArray<T>(raw: string): T[] {
  const cleaned = stripJsonFences(raw);

  try {
    const parsed: unknown = JSON.parse(cleaned);

    if (!Array.isArray(parsed)) {
      throw new ClaudeError("Expected a JSON array from Claude");
    }

    return parsed as T[];
  } catch (error) {
    if (error instanceof ClaudeError) throw error;
    throw new ClaudeError("Failed to parse JSON from Claude response", error);
  }
}

function parseJsonObject<T extends Record<string, unknown>>(raw: string): T {
  const parsed = parseClaudeJSON(raw);
  if (parsed) return parsed as T;

  const cleaned = stripJsonFences(raw);
  try {
    const fallback: unknown = JSON.parse(cleaned);
    if (!fallback || typeof fallback !== "object" || Array.isArray(fallback)) {
      throw new ClaudeError("Expected a JSON object from Claude");
    }
    return fallback as T;
  } catch (error) {
    if (error instanceof ClaudeError) throw error;
    throw new ClaudeError("Failed to parse JSON from Claude response", error);
  }
}

function formatAnthropicError(error: { message?: string; status?: number }): string {
  const raw = error.message ?? "";
  const jsonMatch = raw.match(/\{[\s\S]*\}/);

  if (jsonMatch) {
    try {
      const body = JSON.parse(jsonMatch[0]) as {
        error?: { message?: string };
      };
      const msg = body.error?.message;
      if (msg) {
        if (/credit balance is too low/i.test(msg)) {
          return "AI insights are unavailable — your Anthropic account has no API credits. Add billing at console.anthropic.com, then try again.";
        }
        if (/invalid.*api.*key|authentication/i.test(msg)) {
          return "AI features are not configured. Check ANTHROPIC_API_KEY in .env.local.";
        }
        if (/rate limit/i.test(msg)) {
          return "AI service is busy. Please wait a moment and try again.";
        }
        return msg;
      }
    } catch {
      // fall through to generic message
    }
  }

  if (error.status === 401) {
    return "AI features are not configured. Check ANTHROPIC_API_KEY in .env.local.";
  }
  if (error.status === 429) {
    return "AI service is busy. Please wait a moment and try again.";
  }

  return "AI insights are temporarily unavailable. Please try again later.";
}

async function createMessage(
  system: string,
  user: string
): Promise<string> {
  try {
    const anthropic = getAnthropicClient();

    const message = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: MAX_TOKENS,
      system,
      messages: [{ role: "user", content: user }],
    });

    return extractText(message);
  } catch (error) {
    if (error instanceof ClaudeError) throw error;
    if (error instanceof Anthropic.APIError) {
      throw new ClaudeError(formatAnthropicError(error), error);
    }
    throw new ClaudeError(
      error instanceof Error ? error.message : "Unknown Claude error",
      error
    );
  }
}

const CONNECTION_TYPES: CrossReferenceConnectionType[] = ["word", "theme", "story"];

function normalizeConnectionType(value: unknown): CrossReferenceConnectionType {
  if (typeof value === "string" && CONNECTION_TYPES.includes(value as CrossReferenceConnectionType)) {
    return value as CrossReferenceConnectionType;
  }
  return "theme";
}

function tryParseCrossReferenceItem(item: unknown): ClaudeCrossReferenceItem | null {
  if (!item || typeof item !== "object") return null;

  const ref = item as Record<string, unknown>;

  if (
    typeof ref.surah_num !== "number" ||
    typeof ref.ayah_num !== "number" ||
    typeof ref.concept !== "string" ||
    !ref.concept.trim() ||
    typeof ref.explanation !== "string" ||
    !ref.explanation.trim()
  ) {
    return null;
  }

  return {
    surah_num: ref.surah_num,
    ayah_num: ref.ayah_num,
    concept: ref.concept.trim(),
    explanation: ref.explanation.trim(),
    connection_type: normalizeConnectionType(ref.connection_type),
  };
}

function validateWeeklyReport(raw: Record<string, unknown>): WeeklyTadabburReport {
  const required = [
    "summary",
    "best_insight",
    "theme",
    "next_surah",
    "action_step",
  ] as const;

  for (const key of required) {
    if (typeof raw[key] !== "string" || !raw[key]) {
      throw new ClaudeError(`Weekly report missing or invalid field: ${key}`);
    }
  }

  return {
    summary: (raw.summary as string).trim(),
    best_insight: (raw.best_insight as string).trim(),
    theme: (raw.theme as string).trim(),
    next_surah: (raw.next_surah as string).trim(),
    action_step: (raw.action_step as string).trim(),
  };
}

function toCrossReferenceResult(
  sourceSurah: number,
  sourceAyah: number,
  item: ClaudeCrossReferenceItem
): CrossReferenceResult {
  return {
    source_surah: sourceSurah,
    source_ayah: sourceAyah,
    related_surah: item.surah_num,
    related_ayah: item.ayah_num,
    concept: item.concept,
    explanation: item.explanation,
    connection_type: item.connection_type,
  };
}

// ---------------------------------------------------------------------------
// 1. Cross-references
// ---------------------------------------------------------------------------

export async function getCrossReferences(
  surahNum: number,
  ayahNum: number,
  ayahText: string,
  translation: string
): Promise<CrossReferenceResult[]> {
  const system =
    "You are a Quranic scholar with deep knowledge of classical Tafsir and the Arabic language. " +
    "You find thematic and linguistic connections between Ayahs of the Quran with precision and scholarship.";

  const user =
    `Find 4 Ayahs from the Quran that are thematically or linguistically connected to this verse:\n` +
    `Surah ${surahNum} Ayah ${ayahNum}: ${translation}\n` +
    `Arabic: ${ayahText}\n\n` +
    `For each related Ayah return:\n` +
    `- surah_num (integer)\n` +
    `- ayah_num (integer)\n` +
    `- concept (5 words max — the shared theme)\n` +
    `- explanation (2 sentences — why they are connected)\n` +
    `- connection_type (one of: "word", "theme", "story" — use "word" for shared Arabic roots/vocabulary, "theme" for shared theological theme, "story" for narrative or historical parallel)\n\n` +
    `Return exactly 4 results with one of each connection_type. Return ONLY a JSON array. No preamble. No markdown.`;

  const text = await createMessage(system, user);
  const parsed = parseJsonArray<unknown>(text);
  const items = parsed
    .filter(Boolean)
    .map(tryParseCrossReferenceItem)
    .filter((item): item is ClaudeCrossReferenceItem => item !== null);

  return items.map((item) => toCrossReferenceResult(surahNum, ayahNum, item));
}

// ---------------------------------------------------------------------------
// 2. Tadabbur response
// ---------------------------------------------------------------------------

function tadabburSystemPrompt(noteLanguage?: string): string {
  const base =
    "You are a warm, knowledgeable Islamic guide helping a Muslim reflect deeply on the Quran. " +
    "Respond with scholarly depth but accessible language. Always cite Quran or Hadith sources. " +
    "Never give fatwas or religious rulings. Focus on reflection and understanding.";

  const isUrdu = noteLanguage === "urdu" || noteLanguage === "both";
  if (!isUrdu) return base;

  return (
    base +
    "\n\nIMPORTANT: The user wrote their reflection in Urdu. " +
    "Respond entirely in Urdu using proper Urdu script. " +
    "Use Islamic Urdu vocabulary. " +
    "Your response should feel like a knowledgeable Islamic scholar writing in beautiful Urdu."
  );
}

function tadabburUserPrompt(
  surahNum: number,
  ayahNum: number,
  translation: string,
  userNote: string,
  noteLanguage?: string
): string {
  const isUrdu = noteLanguage === "urdu" || noteLanguage === "both";
  const addressNote = isUrdu
    ? "Respond in exactly 3 paragraphs in Urdu script."
    : "Respond in exactly 3 paragraphs:";

  return (
    `A Muslim wrote this tadabbur (reflection) on Surah ${surahNum} Ayah ${ayahNum}:\n` +
    `Verse: ${translation}\n` +
    `Their reflection: ${userNote}\n\n` +
    `${addressNote}\n` +
    `Paragraph 1: Affirm and deepen what they reflected on. Add one insight they may not have considered.\n` +
    `Paragraph 2: Connect their reflection to one related Quranic concept or authentic Hadith. Cite the source.\n` +
    `Paragraph 3: One practical action they can take today based on this Ayah.\n\n` +
    (isUrdu
      ? "Write warmly and personally in Urdu. Address them directly."
      : "Write warmly and personally. Address them as 'you'.")
  );
}

export async function getTadabburResponse(
  surahNum: number,
  ayahNum: number,
  translation: string,
  userNote: string,
  noteLanguage?: string
): Promise<string> {
  return createMessage(
    tadabburSystemPrompt(noteLanguage),
    tadabburUserPrompt(surahNum, ayahNum, translation, userNote, noteLanguage)
  );
}

export function createTadabburResponseStream(
  surahNum: number,
  ayahNum: number,
  translation: string,
  userNote: string,
  noteLanguage?: string
) {
  const anthropic = getAnthropicClient();

  return anthropic.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: MAX_TOKENS,
    system: tadabburSystemPrompt(noteLanguage),
    messages: [
      {
        role: "user",
        content: tadabburUserPrompt(surahNum, ayahNum, translation, userNote, noteLanguage),
      },
    ],
  });
}

export async function translateReflectionText(
  text: string,
  from: "urdu" | "english",
  to: "urdu" | "english"
): Promise<string> {
  const system =
    "You are a precise translator for Islamic spiritual reflections. " +
    "Keep the meaning exact and preserve the spiritual tone. " +
    "Return ONLY the translation, nothing else.";

  const user =
    `Translate this ${from} text to ${to}.\n\nText: ${text}`;

  return createMessage(system, user);
}

// ---------------------------------------------------------------------------
// 3. Word explanation
// ---------------------------------------------------------------------------

export type WordMetadata = {
  transliteration: string;
  rootLetters: string;
  grammaticalRole: string;
  frequency: number;
  meaning: string;
  contextReason: string;
};

function buildWordMeaningsPrompt(
  word: string,
  surahNum: number,
  ayahNum: number,
  transliteration: string,
  context: string
): { system: string; user: string } {
  const system =
    "You are an expert in Classical Arabic and Quranic linguistics.\n" +
    "CRITICAL RULES:\n" +
    "1. Return ONLY valid JSON. No markdown. No code blocks. No explanations.\n" +
    "2. Start your response with { and end with }\n" +
    "3. Use double quotes for all strings\n" +
    "4. No trailing commas\n" +
    "5. If you do not know a value use empty string '' not null";

  const user =
    `Analyse the Arabic word '${word}' ` +
    `(transliteration: '${transliteration || "unknown"}') in Surah ${surahNum} Ayah ${ayahNum}.\n` +
    `Verse context: ${context}\n\n` +
    `Be concise. Max 4 meanings each language. 2 sentences max for explanations.\n` +
    `For all_urdu_meanings: You MUST provide at least 3 Urdu meanings in proper Urdu script (not transliteration).\n` +
    `Example: ["پہلا مطلب", "دوسرا مطلب", "تیسرا مطلب"]\n` +
    `These are REQUIRED fields. Never return empty array for Urdu.\n\n` +
    `Return ONLY this JSON:\n` +
    `{\n` +
    `  "transliteration": "Latin transliteration",\n` +
    `  "root_letters": "ك ت ب",\n` +
    `  "root_meaning": "core root meaning in one sentence",\n` +
    `  "all_english_meanings": ["meaning 1", "meaning 2", "meaning 3"],\n` +
    `  "all_urdu_meanings": ["پہلا مطلب", "دوسرا مطلب", "تیسرا مطلب"],\n` +
    `  "grammatical_info": {\n` +
    `    "role": "Noun / Verb / Adjective / Particle / Pronoun",\n` +
    `    "form": "singular / dual / plural / masculine / feminine",\n` +
    `    "case": "nominative / accusative / genitive",\n` +
    `    "pattern": "word pattern (e.g. فَعَّلَ)",\n` +
    `    "verb_form": "Form I–X or N/A"\n` +
    `  },\n` +
    `  "frequency_in_quran": 37,\n` +
    `  "lanes_lexicon_meaning": "Lane's Lexicon summary in 1-2 sentences",\n` +
    `  "why_this_word_here": "Why this word here — max 2 sentences",\n` +
    `  "word_family": [{ "word": "related word", "meaning": "brief meaning" }],\n` +
    `  "tafsir_note": "Classical tafsir note in 1-2 sentences"\n` +
    `}\n\n` +
    `IMPORTANT: Return raw JSON only. Start with { immediately. No markdown code blocks.\n` +
    `No text before or after the JSON object.`;

  return { system, user };
}

function validateWordMeanings(raw: Record<string, unknown>): WordMeaningsData {
  const grammatical = raw.grammatical_info;
  const gramObj =
    grammatical && typeof grammatical === "object" && !Array.isArray(grammatical)
      ? (grammatical as Record<string, unknown>)
      : {};

  const toStringArray = (value: unknown): string[] =>
    Array.isArray(value) ? value.map((item) => String(item).trim()).filter(Boolean) : [];

  const toOccurrences = (value: unknown): WordOccurrenceRef[] => {
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const ref = item as Record<string, unknown>;
        if (typeof ref.surah !== "number" || typeof ref.ayah !== "number") return null;
        return {
          surah: ref.surah,
          ayah: ref.ayah,
          context: String(ref.context ?? "").trim(),
        };
      })
      .filter((item): item is WordOccurrenceRef => item !== null);
  };

  const toWordFamily = (value: unknown): WordFamilyEntry[] => {
    if (!Array.isArray(value)) return [];
    return value
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const entry = item as Record<string, unknown>;
        const familyWord = String(entry.word ?? "").trim();
        if (!familyWord) return null;
        return { word: familyWord, meaning: String(entry.meaning ?? "").trim() };
      })
      .filter((item): item is WordFamilyEntry => item !== null);
  };

  return {
    transliteration: String(raw.transliteration ?? "").trim(),
    root_letters: String(raw.root_letters ?? "").trim(),
    root_meaning: String(raw.root_meaning ?? "").trim(),
    all_english_meanings: toStringArray(raw.all_english_meanings).slice(0, 4),
    all_urdu_meanings: toStringArray(raw.all_urdu_meanings).slice(0, 4),
    grammatical_info: {
      role: String(gramObj.role ?? "—").trim(),
      form: String(gramObj.form ?? "—").trim(),
      case: String(gramObj.case ?? "—").trim(),
      pattern: String(gramObj.pattern ?? "—").trim(),
      verb_form: String(gramObj.verb_form ?? "N/A").trim(),
    },
    frequency_in_quran:
      typeof raw.frequency_in_quran === "number" ? raw.frequency_in_quran : 0,
    other_surahs_with_word: toOccurrences(raw.other_surahs_with_word).slice(0, 3),
    lanes_lexicon_meaning: String(raw.lanes_lexicon_meaning ?? "").trim(),
    hans_wehr_meaning: String(raw.hans_wehr_meaning ?? "").trim(),
    why_this_word_here: String(raw.why_this_word_here ?? "").trim(),
    word_family: toWordFamily(raw.word_family).slice(0, 3),
    tafsir_note: String(raw.tafsir_note ?? "").trim(),
    memorization_tip: String(raw.memorization_tip ?? "").trim(),
  };
}

async function createWordMeaningsMessage(system: string, user: string): Promise<string> {
  try {
    const anthropic = getAnthropicClient();
    const message = await anthropic.messages.create({
      model: CLAUDE_MODEL,
      max_tokens: WORD_MEANINGS_MAX_TOKENS,
      system,
      messages: [{ role: "user", content: user }],
    });
    return extractText(message);
  } catch (error) {
    if (error instanceof ClaudeError) throw error;
    if (error instanceof Anthropic.APIError) {
      throw new ClaudeError(formatAnthropicError(error), error);
    }
    throw new ClaudeError(
      error instanceof Error ? error.message : "Unknown Claude error",
      error
    );
  }
}

export async function getWordMetadata(
  word: string,
  surahNum: number,
  ayahNum: number,
  context: string
): Promise<WordMetadata> {
  const system =
    "You are an Arabic language expert specialising in Quranic Arabic linguistics. Respond with valid JSON only.";

  const user =
    `Analyse the Arabic word '${word}' in Surah ${surahNum} Ayah ${ayahNum}.\n` +
    `Verse context: ${context}\n\n` +
    `Return JSON with these exact keys:\n` +
    `- transliteration (Latin script)\n` +
    `- rootLetters (Arabic root letters separated by spaces, e.g. "ك ت ب")\n` +
    `- grammaticalRole (one of: Verb, Noun, Particle, Adjective, Pronoun)\n` +
    `- frequency (approximate count of this root/word in the Quran as a number)\n` +
    `- meaning (plain English, one short sentence)\n` +
    `- contextReason (one sentence on why this word was used in this verse)`;

  const raw = await createMessage(system, user);
  const parsed = parseJsonObject<Record<string, unknown>>(raw);

  return {
    transliteration: String(parsed.transliteration ?? ""),
    rootLetters: String(parsed.rootLetters ?? ""),
    grammaticalRole: String(parsed.grammaticalRole ?? ""),
    frequency: typeof parsed.frequency === "number" ? parsed.frequency : 0,
    meaning: String(parsed.meaning ?? ""),
    contextReason: String(parsed.contextReason ?? ""),
  };
}

export async function getWordExplanation(
  word: string,
  surahNum: number,
  ayahNum: number,
  context: string,
  transliteration = ""
): Promise<WordMeaningsData> {
  return getWordMeanings(word, surahNum, ayahNum, context, transliteration);
}

export async function getWordMeanings(
  word: string,
  surahNum: number,
  ayahNum: number,
  context: string,
  transliteration = ""
): Promise<WordMeaningsData> {
  const { system, user } = buildWordMeaningsPrompt(
    word,
    surahNum,
    ayahNum,
    transliteration,
    context
  );

  try {
    const raw = await createWordMeaningsMessage(system, user);
    const parsed = parseClaudeJSON(raw);
    if (!parsed) {
      return getDefaultWordData(word, transliteration);
    }
    return validateWordMeanings(parsed);
  } catch (error) {
    console.error("getWordMeanings failed:", error);
    return getDefaultWordData(word, transliteration);
  }
}

export function createWordExplanationStream(
  word: string,
  surahNum: number,
  ayahNum: number,
  context: string,
  transliteration = ""
) {
  const anthropic = getAnthropicClient();
  const { system, user } = buildWordMeaningsPrompt(
    word,
    surahNum,
    ayahNum,
    transliteration,
    context
  );

  return anthropic.messages.stream({
    model: CLAUDE_MODEL,
    max_tokens: WORD_MEANINGS_MAX_TOKENS,
    system,
    messages: [{ role: "user", content: user }],
  });
}

// ---------------------------------------------------------------------------
// 4. Commentary summary
// ---------------------------------------------------------------------------

export async function summariseCommentary(
  commentary: string,
  ayahTranslation: string
): Promise<string> {
  const system =
    "You summarise classical Islamic scholarship into clear, accessible English for modern Muslim readers.";

  const user =
    `Summarise this Tafsir commentary on the verse '${ayahTranslation}' into exactly 3 sentences.\n` +
    `Commentary: ${commentary}\n\n` +
    `Preserve the key scholarly insight. Use simple English. Make it feel alive and relevant today.`;

  return createMessage(system, user);
}

// ---------------------------------------------------------------------------
// 5. Weekly tadabbur report
// ---------------------------------------------------------------------------

export async function getWeeklyTadabburReport(
  notes: TadabburNote[],
  userName: string
): Promise<WeeklyTadabburReport> {
  if (notes.length === 0) {
    throw new ClaudeError("Cannot generate a weekly report with no tadabbur notes");
  }

  const system =
    "You are an Islamic growth coach who helps Muslims track and deepen their Quranic reflection journey.";

  const notesBlock = notes
    .map((n) => `Surah ${n.surah_num} Ayah ${n.ayah_num}: ${n.content}`)
    .join("\n");

  const user =
    `Here are ${userName}'s tadabbur reflections from this week:\n` +
    `${notesBlock}\n\n` +
    `Generate a weekly growth report with:\n` +
    `- A 2 sentence summary of their week's spiritual journey\n` +
    `- The most powerful insight from all their reflections (quote it)\n` +
    `- The dominant theme across all their reflections\n` +
    `- One Surah they should focus on next week and why\n` +
    `- One action to deepen their tadabbur practice\n\n` +
    `Return ONLY JSON with keys: summary, best_insight, theme, next_surah, action_step`;

  const text = await createMessage(system, user);
  const raw = parseJsonObject<Record<string, unknown>>(text);
  return validateWeeklyReport(raw);
}

export async function getScholarNotes(
  surahNum: number,
  ayahNum: number,
  translation: string
): Promise<string> {
  const system =
    "You are a Quranic scholar summarising classical Tafsir (Ibn Kathir, al-Tabari, al-Qurtubi) " +
    "into clear, accessible English for modern Muslim readers.";

  const user =
    `Provide a concise scholarly summary (3–4 sentences) of the classical tafsir on ` +
    `Surah ${surahNum}, Ayah ${ayahNum}.\n\n` +
    `Verse translation: ${translation}\n\n` +
    `Cover the main scholarly insights from classical sources. Use simple English. ` +
    `Do not give fatwas. Cite source names where relevant.`;

  return createMessage(system, user);
}

export type VerseTasbeehClaudeResult = {
  tasbeeh_arabic: string;
  tasbeeh_name: string;
  transliteration: string;
  translation: string;
  recommended_count: number;
  why_this_tasbeeh: string;
};

export async function getVerseTasbeehSuggestion(
  surahNum: number,
  ayahNum: number,
  translation: string
): Promise<VerseTasbeehClaudeResult> {
  const system =
    "You are an Islamic scholar who recommends relevant dhikr and tasbeeh after reading Quran verses. " +
    "Respond with valid JSON only.";

  const user =
    `Based on Surah ${surahNum} Ayah ${ayahNum}: ${translation}\n` +
    `Suggest the most relevant Islamic dhikr or tasbeeh to recite after reading this verse.\n\n` +
    `Return JSON:\n` +
    `{\n` +
    `  "tasbeeh_arabic": "Arabic text",\n` +
    `  "tasbeeh_name": "Name",\n` +
    `  "transliteration": "transliteration",\n` +
    `  "translation": "English meaning",\n` +
    `  "recommended_count": 33,\n` +
    `  "why_this_tasbeeh": "Why this tasbeeh connects to this verse"\n` +
    `}`;

  const raw = await createMessage(system, user);
  const parsed = parseJsonObject<VerseTasbeehClaudeResult>(raw);

  return {
    tasbeeh_arabic: String(parsed.tasbeeh_arabic ?? ""),
    tasbeeh_name: String(parsed.tasbeeh_name ?? "Dhikr"),
    transliteration: String(parsed.transliteration ?? ""),
    translation: String(parsed.translation ?? ""),
    recommended_count: Number(parsed.recommended_count) || 33,
    why_this_tasbeeh: String(parsed.why_this_tasbeeh ?? ""),
  };
}

// ---------------------------------------------------------------------------
// Backward compatibility
// ---------------------------------------------------------------------------

/** @deprecated Use getTadabburResponse */
export async function generateTadabburInsight(
  verseText: string,
  translation: string,
  userReflection?: string
): Promise<string> {
  return getTadabburResponse(0, 0, translation, userReflection ?? verseText);
}

export { getAnthropicClient as anthropic };
