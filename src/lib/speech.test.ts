import { describe, expect, it } from "vitest";
import { pickVoice, speakable } from "./speech";

const voice = (name: string, lang: string, localService = true) => ({ name, lang, localService });

describe("ses seçimi", () => {
  it("başka dilin sesini asla seçmez", () => {
    expect(pickVoice([voice("Tolga", "tr-TR")], "fr-FR")).toBeNull();
  });

  it("bölgesi tutan doğal sesi tercih eder", () => {
    const voices = [
      voice("Claude", "fr-CA"),
      voice("Hortense", "fr-FR"),
      voice("Google français", "fr-FR", false),
    ];
    expect(pickVoice(voices, "fr-FR")?.name).toBe("Google français");
    expect(pickVoice(voices, "fr-FR", false)?.name).toBe("Hortense");
  });

  it("Android'in fr_FR yazımını tanır", () => {
    expect(pickVoice([voice("x", "fr_FR")], "fr-FR")).not.toBeNull();
  });
});

it("parantez içindeki notları okumaz", () => {
  expect(speakable("l'homme (m)")).toBe("l'homme");
});
