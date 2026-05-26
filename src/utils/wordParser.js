import {
  getCleanEnglish,
  migrateSetWordsPOS,
  normalizeVocabularyWord,
  parseEnglishWithPartOfSpeech as parseEnglish,
  stripPartOfSpeech
} from './vocabularyUtils';

export { stripPartOfSpeech, migrateSetWordsPOS };

export function parseEnglishWithPartOfSpeech(input) {
  const parsed = parseEnglish(input);
  return { ...parsed, cleanEnglish: parsed.english };
}

export function getSpeakableEnglish(word) {
  return getCleanEnglish(word);
}

export function migrateWordPOS(word) {
  return normalizeVocabularyWord(word);
}
