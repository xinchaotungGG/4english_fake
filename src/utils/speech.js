import * as Speech from 'expo-speech';

export function speakText(text, lang = 'en-US') {
  if (!text) return;
  Speech.stop();
  Speech.speak(text, { language: lang, pitch: 1, rate: 0.9 });
}

export function speakWord(word) {
  if (!word) return;
  Speech.stop();
  Speech.speak(word, { language: 'en-US', pitch: 1, rate: 0.9 });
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
