import { describe, expect, it } from "vitest";
import type { Card } from "./cards";
import { answer, flip, isFinished, playHref, ROUND_SIZE, shortRound, shuffle, startRound } from "./play";

const cards = ["a", "b", "c"].map((id) => ({ id, front: id, back: id }));

describe("oynatma turu", () => {
  it("arkası görülmeden cevap kabul etmez", () => {
    const round = startRound(cards);
    expect(answer(round, true)).toBe(round);
  });

  it("kart ön yüze çevrildikten sonra da cevap verilebilir", () => {
    const round = flip(flip(startRound(cards)));
    expect(round.side).toBe("front");
    expect(answer(round, true).index).toBe(1);
  });

  it("yeni kart ön yüzüyle ve görülmemiş olarak gelir", () => {
    const round = answer(flip(startRound(cards)), true);
    expect(round).toMatchObject({ index: 1, side: "front", seen: false });
  });

  it("bilinmeyenleri toplar, onlarla yeni tur başlar", () => {
    let round = startRound(cards);
    for (const known of [false, true, false]) round = answer(flip(round), known);
    expect(isFinished(round)).toBe(true);
    expect(round.missed.map((c) => c.id)).toEqual(["a", "c"]);
    expect(flip(round)).toBe(round);
    expect(answer(round, true)).toBe(round);
    expect(startRound(round.missed).queue).toHaveLength(2);
  });
});

describe("shuffle", () => {
  it("bütün kartları korur ve girdiyi değiştirmez", () => {
    const input = Array.from({ length: 50 }, (_, i) => i);
    const result = shuffle(input);
    expect([...result].sort((x, y) => x - y)).toEqual(input);
    expect(input[0]).toBe(0);
  });

  it("sırayı değiştirir", () => {
    expect(shuffle([1, 2, 3], () => 0)).toEqual([2, 3, 1]);
  });
});

describe("kısa tur", () => {
  const now = new Date("2027-01-02T12:00:00Z");
  const ago = (days: number) => now.getTime() / 1000 - days * 86_400;
  /** Kimlikleri "ad0", "ad1"… olan kartlar; `answers` sıraya göre cevap üretir. */
  const make = (name: string, count: number, answers?: (i: number) => number[]): Card[] =>
    Array.from({ length: count }, (_, i) => ({
      id: name + i,
      front: name + i,
      back: "",
      ...(answers && { answers: answers(i) }),
    }));
  const ids = (cards: Card[]) => shortRound(cards, now).map(({ id }) => id);
  const countOf = (list: string[], name: string) => list.filter((id) => id.startsWith(name)).length;

  it("hiç oynanmamış grupta ilk 20 kartı sırayla verir", () => {
    const cards = make("yeni", 50);
    expect(ids(cards)).toEqual(cards.slice(0, ROUND_SIZE).map(({ id }) => id));
  });

  it("zorlanılan, tekrarı gelen ve yeni kartları karıştırır", () => {
    const result = ids([
      ...make("yeni", 50),
      ...make("zor", 30, () => [-ago(1)]),
      ...make("eski", 30, () => [ago(3)]),
    ]);
    expect(result).toHaveLength(ROUND_SIZE);
    expect(new Set(result).size).toBe(ROUND_SIZE);
    expect([countOf(result, "zor"), countOf(result, "eski"), countOf(result, "yeni")]).toEqual([8, 4, 8]);
  });

  it("az önce bilinen kart, yeni kart varken geri gelmez", () => {
    const result = ids([...make("az", 20, () => [ago(0.01)]), ...make("yeni", 30)]);
    expect(countOf(result, "yeni")).toBe(ROUND_SIZE);
  });

  it("en uzun süredir görülmeyenler önce gelir", () => {
    const result = ids(make("k", 30, (i) => [ago(i + 2)]));
    expect(result).toEqual(Array.from({ length: ROUND_SIZE }, (_, i) => "k" + (29 - i)));
  });

  it("çoğunlukla bilinse de son cevabı yanlış olan kart geri gelir", () => {
    const slip = make("son", 1, () => [ago(5), ago(4), ago(3), ago(2), -ago(0.01)]);
    expect(ids([...make("yeni", 50), ...slip])).toContain("son0");
  });

  it("yeni kart bitince turu kalanlarla doldurur, az kartta hepsini verir", () => {
    expect(ids(make("zor", 40, () => [-ago(1)]))).toHaveLength(ROUND_SIZE);
    expect(ids(make("az", 7, () => [ago(0.01)]))).toHaveLength(7);
  });

  it("yalnızca 20'den büyük gruplar kısa turla oynanır", () => {
    const group = (count: number) => ({ id: "g", name: "g", cards: make("k", count) });
    expect(playHref(group(20))).toBe("/oyna?id=g");
    expect(playHref(group(21))).toBe("/oyna?id=g&tur=1");
  });
});
