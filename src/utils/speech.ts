export function canSpeak(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export function speakWord(text: string, lang: 'en' | 'ru'): void {
  if (!canSpeak()) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    const targetPrefix = lang === 'en' ? 'en' : 'ru';
    const voices = synth.getVoices();

    const preferredVoice =
      lang === 'en'
        ? voices.find((v) => v.lang === 'en-GB') ??
          voices.find((v) => v.lang === 'en-US') ??
          voices.find((v) => v.lang.toLowerCase().startsWith('en'))
        : voices.find((v) => v.lang === 'ru-RU') ??
          voices.find((v) => v.lang.toLowerCase().startsWith('ru'));

    if (preferredVoice) {
      utterance.voice = preferredVoice;
      utterance.lang = preferredVoice.lang;
    } else {
      utterance.lang = targetPrefix === 'en' ? 'en-GB' : 'ru-RU';
    }

    utterance.rate = 0.92;
    synth.speak(utterance);
  } catch {
    // Gracefully ignore synthesis errors in restricted environments.
  }
}
