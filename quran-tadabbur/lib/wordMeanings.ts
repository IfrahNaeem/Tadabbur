/** Shared word-meanings types — safe for client and server (no Node/Anthropic deps). */

export type WordGrammaticalInfo = {
  role: string;
  form: string;
  case: string;
  pattern: string;
  verb_form: string;
};

export type WordOccurrenceRef = {
  surah: number;
  ayah: number;
  context: string;
};

export type WordFamilyEntry = {
  word: string;
  meaning: string;
};

/** Full linguistic breakdown returned by getWordMeanings */
export type WordMeaningsData = {
  transliteration: string;
  root_letters: string;
  root_meaning: string;
  all_english_meanings: string[];
  all_urdu_meanings: string[];
  grammatical_info: WordGrammaticalInfo;
  frequency_in_quran: number;
  other_surahs_with_word: WordOccurrenceRef[];
  lanes_lexicon_meaning: string;
  hans_wehr_meaning: string;
  why_this_word_here: string;
  word_family: WordFamilyEntry[];
  tafsir_note: string;
  memorization_tip: string;
};

/** Fallback when Claude fails or JSON cannot be parsed — never throw to the UI. */
export function getDefaultWordData(word: string, transliteration = ""): WordMeaningsData {
  return {
    transliteration: transliteration || word,
    root_letters: "—",
    root_meaning: "Analysis unavailable",
    all_english_meanings: [
      "Meaning temporarily unavailable",
      "Please try again in a moment",
    ],
    all_urdu_meanings: ["معنی دستیاب نہیں", "دوبارہ کوشش کریں"],
    grammatical_info: {
      role: "Unknown",
      form: "Unknown",
      case: "Unknown",
      pattern: "—",
      verb_form: "—",
    },
    frequency_in_quran: 0,
    other_surahs_with_word: [],
    lanes_lexicon_meaning: "Classical lexicon data unavailable",
    hans_wehr_meaning: "Dictionary data unavailable",
    why_this_word_here: "Analysis unavailable. Please try again.",
    word_family: [],
    tafsir_note: "Tafsir data unavailable",
    memorization_tip: "Try again in a moment",
  };
}

export function isFallbackWordMeanings(data: WordMeaningsData): boolean {
  return (
    data.root_meaning === "Analysis unavailable" ||
    data.all_english_meanings[0] === "Meaning temporarily unavailable"
  );
}
