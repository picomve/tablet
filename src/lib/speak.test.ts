import { afterEach, beforeEach, expect, it, vi } from "vitest";

type Fake = {
  text: string;
  lang: string;
  voice?: { name: string };
  onstart?: () => void;
  onend?: () => void;
  onerror?: (event: { error: string }) => void;
};

/** İptalden hemen sonra gelen okumayı sessizce yutan tarayıcı. */
class Engine {
  speaking = false;
  pending = false;
  paused = false;
  spoken: Fake[] = [];
  cancelledAt = -Infinity;
  /** Okunan her metin için ne olacağı. */
  behave: (utterance: Fake) => void = (utterance) => utterance.onstart?.();
  getVoices = () => [{ name: "Ses", lang: "fr_FR", localService: true }];
  resume = vi.fn();
  cancel = vi.fn(() => {
    this.speaking = false;
    this.cancelledAt = Date.now();
  });
  speak(utterance: Fake) {
    if (Date.now() - this.cancelledAt < 100) return;
    this.speaking = true;
    this.spoken.push(utterance);
    setTimeout(() => this.behave(utterance), 10);
  }
}

let engine: Engine;
let speech: typeof import("./speech");

beforeEach(async () => {
  vi.useFakeTimers();
  vi.resetModules();
  engine = new Engine();
  vi.stubGlobal("window", { speechSynthesis: engine });
  vi.stubGlobal("navigator", { onLine: true });
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      constructor(public text: string) {}
    },
  );
  speech = await import("./speech");
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("ilk dokunuşta beklemeden ve iptal etmeden okur", () => {
  speech.speak(["être"], "fr-FR");
  expect(engine.cancel).not.toHaveBeenCalled();
  expect(engine.spoken.map((u) => [u.text, u.lang, u.voice?.name])).toEqual([
    ["être", "fr_FR", "Ses"],
  ]);
  vi.advanceTimersByTime(20);
  expect(speech.readSpeech().status).toBe("speaking");
  engine.spoken[0].onend?.();
  expect(speech.readSpeech().status).toBe("idle");
});

it("okurken yeni dokunuş öncekini keser, yenisi kaybolmaz", () => {
  speech.speak(["être"], "fr-FR");
  vi.advanceTimersByTime(20);
  speech.speak(["avoir"], "fr-FR");
  // Kesilen okumanın geç gelen olayları yenisini bozmaz.
  engine.spoken[0].onerror?.({ error: "interrupted" });
  vi.advanceTimersByTime(1000);
  expect(engine.spoken.map((u) => u.text)).toEqual(["être", "avoir"]);
  expect(speech.readSpeech()).toMatchObject({ key: "avoir", status: "speaking" });
});

it("seçilen ses çalışmazsa bir kez de sesi tarayıcıya bırakır", () => {
  engine.behave = (u) => (u.voice ? u.onerror?.({ error: "voice-unavailable" }) : u.onstart?.());
  speech.speak(["être"], "fr-FR");
  vi.advanceTimersByTime(1000);
  expect(engine.spoken.map((u) => u.voice?.name)).toEqual(["Ses", undefined]);
  expect(speech.readSpeech().status).toBe("speaking");
});

it("motor hiç cevap vermezse sessiz kalmaz, hatayı bildirir", () => {
  engine.behave = () => {};
  speech.speak(["être"], "fr-FR");
  vi.advanceTimersByTime(10_000);
  expect(speech.readSpeech()).toMatchObject({ status: "failed", error: "no-response" });
  speech.dismissSpeechError();
  expect(speech.readSpeech().status).toBe("idle");
});

const REMOTE = { name: "Google français", lang: "fr-FR", localService: false };
const LOCAL = { name: "Hortense", lang: "fr-FR", localService: true };

it("internet yokken cihazda ses de yoksa bekletmeden söyler", () => {
  vi.stubGlobal("navigator", { onLine: false });
  engine.getVoices = () => [REMOTE];
  speech.speak(["être"], "fr-FR");
  expect(engine.spoken).toEqual([]);
  expect(speech.readSpeech()).toMatchObject({ status: "failed", error: "offline" });
});

it("internetteki ses cevap vermezse cihazdaki sese geçer", () => {
  engine.getVoices = () => [REMOTE, LOCAL];
  engine.behave = (u) => u.voice?.name === "Hortense" && u.onstart?.();
  speech.speak(["être"], "fr-FR");
  vi.advanceTimersByTime(5000);
  expect(engine.spoken.map((u) => u.voice?.name)).toEqual(["Google français", "Hortense"]);
  expect(speech.readSpeech().status).toBe("speaking");
});

it("yazarken kelimeler birbirini kesmez, birikenler birlikte okunur", () => {
  speech.speakTyped("Korkma,", "fr-FR");
  vi.advanceTimersByTime(20);
  speech.speakTyped("sönmez", "fr-FR");
  speech.speakTyped("bu", "fr-FR");
  expect(engine.cancel).not.toHaveBeenCalled();
  engine.speaking = false;
  engine.spoken[0].onend?.();
  expect(engine.spoken.map((u) => u.text)).toEqual(["Korkma,", "sönmez bu"]);
});

it("satırın okunması bekleyen kelimelerin yerine geçer, yeni kelime satırı keser", () => {
  speech.speakTyped("Korkma,", "fr-FR");
  vi.advanceTimersByTime(20);
  speech.speakTyped("sönmez", "fr-FR");
  speech.speak(["Korkma, sönmez"], "fr-FR");
  vi.advanceTimersByTime(1000);
  speech.speakTyped("al", "fr-FR");
  vi.advanceTimersByTime(1000);
  expect(engine.spoken.map((u) => u.text)).toEqual(["Korkma,", "Korkma, sönmez", "al"]);
});

it("ses çalınamadıysa her kelimede yeniden denemez; durdurunca susar", () => {
  engine.behave = () => {};
  speech.speakTyped("a", "fr-FR");
  vi.advanceTimersByTime(10_000);
  const tries = engine.spoken.length;
  speech.speakTyped("b", "fr-FR");
  expect(engine.spoken.length).toBe(tries);
  speech.dismissSpeechError();
  speech.speak(["c"], "fr-FR");
  speech.stopSpeech();
  vi.advanceTimersByTime(10_000);
  expect(speech.readSpeech().status).toBe("idle");
});
