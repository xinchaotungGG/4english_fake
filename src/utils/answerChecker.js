import {
  isEnglishAnswerCorrect,
  isVietnameseAnswerCorrect,
  normalizeEnglishAnswer
} from './vocabularyUtils';

export function normalizeAnswer(value) {
  return normalizeEnglishAnswer(value);
}

export function isAnswerCorrect(input, target) {
  return isEnglishAnswerCorrect(input, target);
}

export { isEnglishAnswerCorrect, isVietnameseAnswerCorrect };
