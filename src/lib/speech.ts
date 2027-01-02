/** Tarayıcının kendi sesleriyle okuma (Web Speech API). Sunucu ve anahtar gerekmez. */

export const LANGUAGES = [
  { code: "fr-FR", name: "Fransızca" },
  { code: "en-US", name: "İngilizce" },
  { code: "de-DE", name: "Almanca" },
  { code: "es-ES", name: "İspanyolca" },
  { code: "it-IT", name: "İtalyanca" },
  { code: "sv-SE", name: "İsveççe" },
  { code: "ru-RU", name: "Rusça" },
  { code: "ar-SA", name: "Arapça" },
  { code: "ja-JP", name: "Japonca" },
  { code: "ko-KR", name: "Korece" },
  { code: "tr-TR", name: "Türkçe" },
] as const;

export function languageName(code: string): string {
  return LANGUAGES.find((language) => language.code === code)?.name ?? code;
}

type Voice = Pick<SpeechSynthesisVoice, "lang" | "name" | "localService">;

// Android "fr_FR" yazar.
const normalize = (lang: string) => lang.replace("_", "-").toLowerCase();

/** Aynı dildeki en iyi ses: önce bölgesi tutan, sonra doğal sesler. */
export function pickVoice<T extends Voice>(voices: T[], lang: string, online = true): T | null {
  const target = normalize(lang);
  const primary = target.split("-")[0];
  const score = (voice: T) =>
    (normalize(voice.lang) === target ? 4 : 0) +
    (/natural|google|premium|enhanced/i.test(voice.name) ? 2 : 0) +
    (voice.localService ? 1 : 0);
  return (
    voices
      .filter((voice) => normalize(voice.lang).split("-")[0] === primary)
      // Uzak sesler internetsiz çalışmaz.
      .filter((voice) => online || voice.localService)
      .sort((a, b) => score(b) - score(a))[0] ?? null
  );
}

/** Parantez içi notlar okunmaz: "l'homme (m)" → "l'homme". */
export function speakable(text: string): string {
  return text.replace(/\s*\([^)]*\)/g, "").trim();
}

function synth(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;
}

/** Sesler sonradan yüklenebilir; liste boşken var sayılır. */
export function canSpeak(lang: string): boolean {
  const engine = synth();
  if (!engine) return false;
  const voices = engine.getVoices();
  return voices.length === 0 || pickVoice(voices, lang) !== null;
}

export function subscribeVoices(listener: () => void): () => void {
  const engine = synth();
  engine?.addEventListener?.("voiceschanged", listener);
  return () => engine?.removeEventListener?.("voiceschanged", listener);
}

/** Verilen metinleri sırayla okur; önceki okuma kesilir. */
export function speak(texts: string[], lang: string) {
  const engine = synth();
  if (!engine) return;
  engine.cancel();
  const voice = pickVoice(engine.getVoices(), lang, navigator.onLine);
  for (const text of texts.map(speakable).filter(Boolean)) {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    if (voice) utterance.voice = voice;
    // İlk kez duyulan kelimeler için biraz yavaş.
    utterance.rate = 0.85;
    engine.speak(utterance);
  }
}
