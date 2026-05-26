import * as Speech from 'expo-speech';
import { getCleanEnglish, stripPartOfSpeech } from './vocabularyUtils';

export function speakText(text, lang = 'en-US') {
  if (!text) return;
  Speech.stop();
  Speech.speak(text, { language: lang, pitch: 1, rate: 0.9 });
}

/**
 * Speak only the clean English word, stripping any part-of-speech annotation.
 * Accepts either a string or a word object.
 */
export function getSpeakTextFromWord(word, mode = 'word') {
  if (!word) return '';
  if (mode === 'sentence') {
    return stripPartOfSpeech(word.example || word.sentence || word.english || word.word || '');
  }
  return getCleanEnglish(word);
}

export function speakEnglish(text, accent = 'US') {
  const cleanText = stripPartOfSpeech(text);
  if (!cleanText) return;
  Speech.stop();
  Speech.speak(cleanText, { language: accent === 'UK' ? 'en-GB' : 'en-US', pitch: 1, rate: 0.9 });
}

export function speakWord(wordOrString, accent = 'US') {
  const text = typeof wordOrString === 'string'
    ? stripPartOfSpeech(wordOrString)
    : getSpeakTextFromWord(wordOrString);
  speakEnglish(text, accent);
}

export function playWrongSound() {
  try {
    const AudioCtx = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (AudioCtx) {
      const ctx = new AudioCtx();
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = 180;
      gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);
      oscillator.start();
      oscillator.stop(ctx.currentTime + 0.2);
    }
  } catch (e) {
    // Fallback: silent on platforms without AudioContext
  }
}

export function stopSpeak() {
  Speech.stop();
}
