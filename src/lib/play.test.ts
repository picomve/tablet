import { describe, expect, it } from "vitest";
import { answer, flip, isFinished, shuffle, startRound } from "./play";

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
