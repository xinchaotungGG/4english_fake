const POS_LABELS = new Set([
  'n', 'noun', 'v', 'verb', 'adj', 'adjective', 'adv', 'adverb',
  'prep', 'preposition', 'conj', 'conjunction', 'pron', 'pronoun',
  'det', 'determiner', 'interj', 'interjection', 'phr', 'phrase',
  'phr v', 'phrasal verb', 'idiom', 'modal', 'aux', 'auxiliary',
  'num', 'number', 'abbr', 'abbreviation', 'collocation'
]);

const TRAILING_POS = /^(.+?)\s*\(([^)]+)\)\s*$/;

function isPartOfSpeech(candidate) {
  return candidate
    .toLowerCase()
    .split('/')
    .map((item) => item.trim())
    .every((item) => POS_LABELS.has(item));
}

export function extractPartOfSpeech(text) {
  const match = String(text || '').trim().match(TRAILING_POS);
  if (!match || !isPartOfSpeech(match[2])) return '';
  return match[2].trim();
}

export function stripPartOfSpeech(text) {
  const trimmed = String(text || '').trim();
  const match = trimmed.match(TRAILING_POS);
  return match && isPartOfSpeech(match[2]) ? match[1].trim() : trimmed;
}

export function parseEnglishWithPartOfSpeech(input) {
  const englishRaw = String(input || '').trim();
  return {
    english: stripPartOfSpeech(englishRaw),
    englishRaw,
    partOfSpeech: extractPartOfSpeech(englishRaw)
  };
}

function normalizeText(text) {
  return String(text || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:]+$/g, '')
    .trim();
}

export function normalizeEnglishAnswer(text) {
  return normalizeText(stripPartOfSpeech(text));
}

export function splitVietnameseMeanings(text) {
  return String(text || '')
    .split(/[,;/]+/)
    .map((meaning) => meaning.trim())
    .filter(Boolean);
}

export function normalizeVietnameseAnswer(text) {
  return normalizeText(text);
}

export function isVietnameseAnswerCorrect(userAnswer, correctVietnamese) {
  const normalizedUser = normalizeVietnameseAnswer(userAnswer);
  const normalizedCorrect = normalizeVietnameseAnswer(correctVietnamese);
  if (!normalizedUser) return false;
  if (normalizedUser === normalizedCorrect) return true;
  const validMeanings = new Set(
    splitVietnameseMeanings(correctVietnamese).map(normalizeVietnameseAnswer)
  );
  const submittedMeanings = splitVietnameseMeanings(userAnswer).map(normalizeVietnameseAnswer);
  return submittedMeanings.length > 0 && submittedMeanings.every((meaning) => validMeanings.has(meaning));
}

export function isEnglishAnswerCorrect(userAnswer, correctEnglish) {
  const normalizedUser = normalizeEnglishAnswer(userAnswer);
  return Boolean(normalizedUser) && normalizedUser === normalizeEnglishAnswer(correctEnglish);
}

export function getCleanEnglish(wordOrText) {
  if (typeof wordOrText === 'string') return stripPartOfSpeech(wordOrText);
  if (!wordOrText) return '';
  return stripPartOfSpeech(wordOrText.english || wordOrText.word || wordOrText.englishRaw || '');
}

export function normalizeVocabularyWord(word) {
  if (!word) return word;
  const originalEnglish = word.englishRaw || word.english || word.word || '';
  const parsed = parseEnglishWithPartOfSpeech(originalEnglish);
  const partOfSpeech = word.partOfSpeech || word.type || parsed.partOfSpeech || '';
  const english = parsed.english;
  const englishRaw = word.englishRaw || (partOfSpeech ? `${english} (${partOfSpeech})` : english);
  const vietnamese = word.vietnamese || word.vietnameseMeaning || '';

  return {
    ...word,
    word: english,
    english,
    englishRaw,
    type: partOfSpeech,
    partOfSpeech,
    vietnamese,
    vietnameseMeaning: vietnamese,
    englishMeaning: word.englishMeaning || vietnamese,
    meanings: Array.isArray(word.meanings) && word.meanings.length
      ? word.meanings
      : splitVietnameseMeanings(vietnamese),
    ukPhonetic: word.ukPhonetic || word.phoneticUK || word.phonetic || '',
    usPhonetic: word.usPhonetic || word.phoneticUS || word.phonetic || '',
    phoneticUK: word.phoneticUK || word.ukPhonetic || word.phonetic || '',
    phoneticUS: word.phoneticUS || word.usPhonetic || word.phonetic || ''
  };
}

export function migrateSetWordsPOS(set) {
  if (!set) return set;
  return { ...set, words: (set.words || []).map(normalizeVocabularyWord) };
}

export function parseVocabularyEntries(input, termSeparator = 'colon', itemSeparator = 'newline') {
  const itemDelimiter = itemSeparator === 'semicolon' ? ';' : '\n';
  const termDelimiter = termSeparator === 'tab' ? '\t' : termSeparator === 'comma' ? ',' : ':';
  return String(input || '')
    .split(itemDelimiter)
    .map((line) => {
      const delimiterIndex = line.indexOf(termDelimiter);
      if (delimiterIndex < 0) return null;
      const englishInput = line.slice(0, delimiterIndex).trim();
      const vietnamese = line.slice(delimiterIndex + termDelimiter.length).trim();
      if (!englishInput || !vietnamese) return null;
      return {
        ...parseEnglishWithPartOfSpeech(englishInput),
        vietnamese,
        meanings: splitVietnameseMeanings(vietnamese)
      };
    })
    .filter(Boolean);
}
