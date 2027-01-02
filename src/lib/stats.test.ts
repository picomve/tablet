import { describe, expect, it } from "vitest";
import { periods, strugglingCards, successRate, tally } from "./stats";

// 1 Ocak 2027 Cuma, 10:30 (yerel saat).
const now = new Date(2027, 0, 1, 10, 30);
const at = (day: number, hour = 9, month = 0, year = 2027) =>
  Math.floor(new Date(year, month, day, hour).getTime() / 1000);
const card = (id: string, answers?: number[]) => ({ id, front: id, back: id, answers });

describe("toplam ve oran", () => {
  it("bilinen ve bilinmeyenleri sayar", () => {
    const total = tally([card("a", [1, -2, 3]), card("b"), card("c", [-4])]);
    expect(total).toEqual({ known: 2, missed: 2 });
    expect(successRate(total)).toBe(50);
  });

  it("cevap yokken sıfır değil, null döner", () => {
    expect(successRate({ known: 0, missed: 0 })).toBeNull();
    expect(successRate({ known: 0, missed: 3 })).toBe(0);
  });
});

describe("periods", () => {
  it("günlük: 14 gün, bugün sonda, eski cevaplar dışarıda", () => {
    const list = periods(
      [card("a", [at(1, 0), -at(1), at(31, 23, 11, 2026)]), card("b", [at(1, 1, 11, 2026), at(1)])],
      "day",
      now,
    );
    expect(list).toHaveLength(14);
    expect(list[13]).toEqual({ start: new Date(2027, 0, 1), known: 2, missed: 1, cards: 2 });
    expect(list[12]).toMatchObject({ known: 1, missed: 0, cards: 1 });
    expect(list.reduce((sum, p) => sum + p.known + p.missed, 0)).toBe(4);
  });

  it("saatlik: şu anki saat sonda, gece yarısını aşar", () => {
    const list = periods([card("a", [at(1, 10), -at(31, 11, 11, 2026), at(31, 10, 11, 2026)])], "hour", now);
    expect(list).toHaveLength(24);
    expect(list[23]).toMatchObject({ start: new Date(2027, 0, 1, 10), known: 1 });
    expect(list[0]).toMatchObject({ start: new Date(2026, 11, 31, 11), missed: 1, known: 0 });
  });

  it("haftalık: hafta pazartesi başlar, pazar önceki haftaya girer", () => {
    const list = periods([card("a", [at(28, 0, 11, 2026), -at(27, 23, 11, 2026)])], "week", now);
    expect(list).toHaveLength(12);
    expect(list[11]).toMatchObject({ start: new Date(2026, 11, 28), known: 1, missed: 0 });
    expect(list[10]).toMatchObject({ known: 0, missed: 1 });
    const sunday = periods([], "week", new Date(2027, 0, 3, 12));
    expect(sunday[11].start).toEqual(new Date(2026, 11, 28));
  });
});

describe("strugglingCards", () => {
  const ids = (cards: ReturnType<typeof card>[]) => strugglingCards(cards).map((c) => c.id);

  it("hiç cevaplanmayanı ve bilineni almaz, en zoru başa koyar", () => {
    expect(
      ids([card("yeni"), card("bilinen", [1, 2]), card("yarı", [-1, 2]), card("zor", [-1, -2])]),
    ).toEqual(["zor", "yarı"]);
  });

  it("öğrenilen kart listeden çıkar", () => {
    expect(ids([card("a", [-1, -2, -3, 4, 5])])).toEqual(["a"]);
    expect(ids([card("a", [-1, -2, -3, 4, 5, 6])])).toEqual([]);
  });
});
