import { describe, expect, it } from "vitest";
import type { Card, Data } from "./cards";
import {
  checkTyped,
  isText,
  joinText,
  nextPart,
  partSteps,
  setText,
  splitText,
  textCards,
  wholeStep,
} from "./recite";
import { syncData } from "./sync-merge";

const cards = (...parts: string[]): Card[] =>
  parts.map((front, i) => ({ id: `k${i}`, front, back: "" }));
const phrase = ({ words }: { words: { text: string }[] }) => words.map((w) => w.text).join(" ");

describe("metni bölme", () => {
  it("kıtaları boş satırdan ayırır, boşlukları temizler", () => {
    expect(splitText("\r\n  bir  iki\r\nüç\r\n \r\n\r\ndört\n***\n")).toEqual(["bir iki\nüç", "dört"]);
    expect(splitText(" \n\n ")).toEqual([]);
  });

  it("uzun kıtayı dörder satıra ayırır, tek satır bırakmaz", () => {
    const lines = (n: number) => Array.from({ length: n }, (_, i) => `satır ${i}`).join("\n");
    const sizes = (n: number) => splitText(lines(n)).map((part) => part.split("\n").length);
    expect([sizes(6), sizes(8), sizes(9), sizes(14)]).toEqual([[6], [4, 4], [4, 5], [4, 4, 4, 2]]);
  });

  it("düz yazıyı noktalamadan böler, kelime kaybetmez", () => {
    const text = `${"a ".repeat(7)}son, ${"b ".repeat(20)}bitti.`;
    const lines = splitText(text).join("\n").split("\n");
    expect(lines[0]).toBe("a a a a a a a son,");
    expect(lines.every((line) => line.split(" ").length <= 12)).toBe(true);
    expect(lines.join(" ")).toBe(text);
  });
});

describe("adımlar", () => {
  it("satır kelime kelime büyür, sonra 1 ve 1+2 ezberden yazılır", () => {
    const steps = partSteps(cards("Korkma, sönmez bu\nal sancak"), 0);
    expect(steps.map(phrase)).toEqual([
      "Korkma,",
      "Korkma, sönmez",
      "Korkma, sönmez bu",
      "Korkma, sönmez bu",
      "al",
      "al sancak",
      "Korkma, sönmez bu al sancak",
    ]);
    expect(steps.map((step) => step.fresh)).toEqual([0, 1, 2, -1, 0, 1, -1]);
    expect(steps.at(-1)).toMatchObject({ title: "1 + 2. satır", record: ["k0"] });
    expect(steps.slice(0, -1).every((step) => step.record.length === 0)).toBe(true);
  });

  it("sonraki bölümün sonunda metin baştan buraya kadar yazılır", () => {
    const steps = partSteps(cards("bir", "iki", "üç"), 1);
    expect(phrase(steps.at(-1)!)).toBe("bir iki");
    expect(steps.map((step) => step.record)).toEqual([[], ["k1"], ["k0"]]);
  });

  it("tek başına duran çizgi kelime sayılmaz", () => {
    expect(wholeStep(cards("— Gel — dedi"), "").words.map((w) => w.text)).toEqual(["— Gel —", "dedi"]);
  });

  it("son cevabı doğru olmayan ilk bölümden devam eder", () => {
    const [a, b, c] = cards("a", "b", "c");
    expect(nextPart([{ ...a, answers: [-1, 2] }, { ...b, answers: [3, -4] }, c])).toBe(1);
    expect(nextPart([{ ...a, answers: [1] }])).toBe(-1);
  });
});

describe("yazı kontrolü", () => {
  const { words } = wholeStep(cards("Korkma, sönmez IŞIK l'été"), "");

  it("büyük harf, noktalama ve harf işaretlerine takılmaz", () => {
    expect(checkTyped(words, "korkma sonmez ışık lete").done).toBe(4);
    expect(checkTyped(words, " , KORKMA,  Sönmez; isik l’été.").done).toBe(4);
  });

  it("yarım kelimeyi yanlış saymaz, bitmiş yanlış kelimeyi sayar", () => {
    expect(checkTyped(words, "korkma sön")).toEqual({ done: 1, wrong: false, typo: false });
    expect(checkTyped(words, "korkma sen")).toEqual({ done: 1, wrong: false, typo: true });
    expect(checkTyped(words, "korkma sen ")).toEqual({ done: 1, wrong: true, typo: false });
    expect(checkTyped(words, "korkma ışık sönmez")).toEqual({ done: 1, wrong: true, typo: false });
  });
});

describe("metni saklama", () => {
  const data = (list: Card[]): Data => ({ version: 1, groups: [{ id: "g", name: "Şiir", cards: list }] });

  it("yalnızca arkası boş kartlardan oluşan grup metindir", () => {
    expect(isText(data(textCards("a\n\nb")).groups[0])).toBe(true);
    expect(isText(data([]).groups[0])).toBe(false);
    expect(isText(data([...cards("a"), { id: "x", front: "a", back: "b" }]).groups[0])).toBe(false);
  });

  it("düzeltme cevapları korur; araya eklenen bölümün sırası eşitlemede bozulmaz", () => {
    const old = data(cards("bir", "iki").map((card) => ({ ...card, answers: [5] })));
    const next = setText(old, "g", "bir\n\nyeni\n\niki", 1000);
    expect(next.groups[0].cards[0]).toBe(old.groups[0].cards[0]);
    expect(joinText(syncData(next, old).groups[0].cards)).toBe("bir\n\nyeni\n\niki");
  });

  it("çıkarılan bölüm diğer cihazdan geri gelmez", () => {
    const old = data(cards("bir", "iki", "üç"));
    const next = setText(old, "g", "iki\n\nüç", 1000);
    expect(next.deleted).toEqual({ k2: 1000 });
    expect(joinText(syncData(next, old).groups[0].cards)).toBe("iki\n\nüç");
  });
});
