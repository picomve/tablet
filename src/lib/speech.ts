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

export type SpeechState = {
  /** Okunan metinler; hangi düğmenin çalıştığını söyler. */
  key: string | null;
  status: "idle" | "waiting" | "speaking" | "failed";
  lang: string;
  /**
   * Tarayıcının hata kodu; hiç cevap gelmediyse "no-response", internet yokken
   * cihazda o dilin sesi de yoksa "offline".
   */
  error?: string;
};

const IDLE: SpeechState = { key: null, status: "idle", lang: "" };
/** Bu sürede ses başlamazsa motor cevap vermiyor sayılır. */
const START_TIMEOUT = 3000;
/** İptal eşzamansız işler; hemen ardından gelen okumayı da susturabilir. */
const AFTER_CANCEL = 250;

const listeners = new Set<() => void>();
let state = IDLE;
let timer: ReturnType<typeof setTimeout> | undefined;
// Okuma bitmeden bellekten silinirse olayları hiç gelmez.
let current: SpeechSynthesisUtterance[] = [];

function setState(next: SpeechState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const readSpeech = () => state;
export const serverSpeech = () => IDLE;
export const speechKey = (texts: string[]) => texts.join("\n");
export function subscribeSpeech(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export function dismissSpeechError() {
  if (state.status === "failed") setState(IDLE);
}

const AUTO_KEY = "tablet:auto-speech";

/** Metin yazılırken kelimeler kendiliğinden okunsun mu? Kapatılmadıysa açık. */
export function readAutoSpeech(): boolean {
  try {
    return window.localStorage.getItem(AUTO_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setAutoSpeech(on: boolean) {
  try {
    if (on) window.localStorage.removeItem(AUTO_KEY);
    else window.localStorage.setItem(AUTO_KEY, "off");
  } catch {
    return;
  }
  if (!on) stopSpeech();
  listeners.forEach((listener) => listener());
}

/** Yazılan kelime okunurken yazılan yeni kelimeler. Başka bir şey okunurken null. */
let typed: string[] | null = null;

/** Yazılan kelimeyi okur. Önceki kelimeyi kesmez, birikenler o bitince birlikte okunur. */
export function speakTyped(word: string, lang: string) {
  if (state.status === "failed") return;
  if (typed && state.status !== "idle") {
    typed.push(word);
    return;
  }
  speak([word], lang);
  typed = [];
}

export function stopSpeech() {
  const engine = synth();
  if (!engine || state.status === "idle" || state.status === "failed") return;
  typed = null;
  setState(IDLE);
  stopThen(engine, () => {});
}

/** Verilen metinleri sırayla okur; önceki okuma kesilir. */
export function speak(texts: string[], lang: string) {
  const engine = synth();
  if (!engine) return;
  typed = null;
  const key = speechKey(texts);
  const voices = engine.getVoices();
  if (!navigator.onLine && voices.length > 0 && !pickVoice(voices, lang, false)) {
    return stopThen(engine, () => setState({ key, status: "failed", lang, error: "offline" }));
  }
  setState({ key, status: "waiting", lang });
  stopThen(engine, () => play(engine, texts, lang, pickVoice(voices, lang, navigator.onLine), true));
}

/** Motor boşsa beklemeden başlar: iOS ilk okumayı dokunuşun içinde ister. */
function stopThen(engine: SpeechSynthesis, next: () => void) {
  clearTimeout(timer);
  current = [];
  if (engine.paused) engine.resume();
  if (!engine.speaking && !engine.pending) return next();
  engine.cancel();
  timer = setTimeout(next, AFTER_CANCEL);
}

/** Olmazsa bir kez daha dener: uzak sesten cihazdakine geçer, o da yoksa seçimi tarayıcıya bırakır. */
function play(
  engine: SpeechSynthesis,
  texts: string[],
  lang: string,
  voice: SpeechSynthesisVoice | null,
  first: boolean,
) {
  const key = speechKey(texts);
  const utterances = texts
    .map(speakable)
    .filter(Boolean)
    .map((text) => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = voice?.lang ?? lang;
      if (voice) utterance.voice = voice;
      // İlk kez duyulan kelimeler için biraz yavaş.
      utterance.rate = 0.85;
      return utterance;
    });
  if (utterances.length === 0) return setState(IDLE);

  function fail(error: string) {
    if (current !== utterances) return;
    stopThen(engine, () => {
      if (first) {
        // Bağlantı var görünüp internet olmayabilir.
        const local = voice?.localService ? null : pickVoice(engine.getVoices(), lang, false);
        play(engine, texts, lang, local, false);
      } else setState({ key, status: "failed", lang, error });
    });
  }

  current = utterances;
  for (const utterance of utterances) {
    utterance.onstart = () => {
      if (current !== utterances) return;
      clearTimeout(timer);
      setState({ key, status: "speaking", lang });
    };
    utterance.onerror = (event) => fail(event.error);
  }
  utterances[utterances.length - 1].onend = () => {
    if (current !== utterances) return;
    clearTimeout(timer);
    current = [];
    setState(IDLE);
    if (typed?.length) speakTyped(typed.join(" "), lang);
  };
  utterances.forEach((utterance) => engine.speak(utterance));
  timer = setTimeout(() => fail("no-response"), START_TIMEOUT);
}
