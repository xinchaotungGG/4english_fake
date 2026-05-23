export function normalizeAnswer(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()"'“”‘’…–—]/g, '')
    .replace(/\u00A0/g, '');
}

export function isAnswerCorrect(input, target) {
  return normalizeAnswer(input) === normalizeAnswer(target);
}
