/**
 * Server-side input sanitization utilities.
 *
 * All user-supplied text that reaches Claude or is persisted to the database
 * must pass through one of these helpers first.
 *
 * Import in API route handlers only — NOT in client components.
 */

/** Maximum lengths enforced at the API boundary */
export const MAX_NOTE_LENGTH = 5000;
export const MAX_SEARCH_LENGTH = 200;
export const MAX_WORD_LENGTH = 100;
export const MAX_CLAUDE_INPUT = 2000;

// ---------------------------------------------------------------------------
// HTML stripping
// ---------------------------------------------------------------------------

/**
 * Removes HTML/XML tags from a string.
 * Uses a simple regex — sufficient for plain-text input fields that should
 * never contain markup. Does NOT attempt to parse or render HTML.
 */
export function stripHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")       // remove tags
    .replace(/&lt;/g, "<")         // decode common entities
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim();
}

// ---------------------------------------------------------------------------
// Prompt injection defense
// ---------------------------------------------------------------------------

/**
 * List of well-known prompt-injection patterns.
 * These phrases have no legitimate place in a Quranic reflection journal.
 */
const INJECTION_PATTERNS: [RegExp, string][] = [
  [/ignore\s+(all\s+)?previous\s+instructions?/gi, ""],
  [/forget\s+(all\s+)?previous\s+instructions?/gi, ""],
  [/you\s+are\s+now\s+/gi, ""],
  [/act\s+as\s+(if\s+you\s+are\s+)?/gi, ""],
  [/system\s*prompt/gi, ""],
  [/new\s+instructions?:/gi, ""],
  [/override\s+instructions?/gi, ""],
  [/disregard\s+(previous\s+)?instructions?/gi, ""],
  [/\[INST\]/gi, ""],
  [/\[\/INST\]/gi, ""],
  [/<<SYS>>/gi, ""],
  [/<\|system\|>/gi, ""],
];

/**
 * Removes known prompt-injection phrases from user text before it is
 * forwarded to Claude.
 */
function stripPromptInjection(text: string): string {
  let result = text;
  for (const [pattern, replacement] of INJECTION_PATTERNS) {
    result = result.replace(pattern, replacement);
  }
  return result;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Sanitize general user content before persisting to the database.
 * Strips HTML and enforces the note character limit.
 */
export function sanitizeUserContent(
  text: string,
  maxLength: number = MAX_NOTE_LENGTH
): string {
  return stripHtml(text).slice(0, maxLength);
}

/**
 * Sanitize user-supplied text before including it in a Claude prompt.
 * Strips HTML, removes prompt-injection phrases, and caps length.
 */
export function sanitizeForClaude(
  text: string,
  maxLength: number = MAX_CLAUDE_INPUT
): string {
  return stripPromptInjection(stripHtml(text)).slice(0, maxLength).trim();
}

/**
 * Sanitize a search query: strip HTML, collapse whitespace, cap length.
 */
export function sanitizeSearchQuery(text: string): string {
  return stripHtml(text)
    .replace(/\s+/g, " ")
    .slice(0, MAX_SEARCH_LENGTH)
    .trim();
}

/**
 * Sanitize a single Arabic word or short token (word card, vocabulary save).
 */
export function sanitizeWord(text: string): string {
  return stripHtml(text).slice(0, MAX_WORD_LENGTH).trim();
}
