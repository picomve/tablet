import type { Card } from "./cards";

export type Tally = { known: number; missed: number };

export const answerCount = (tally: Tally) => tally.known + tally.missed;

export function tally(cards: Card[]): Tally {
  const total = { known: 0, missed: 0 };
  for (const card of cards) {
    for (const answer of card.answers ?? []) total[answer > 0 ? "known" : "missed"]++;
  }
  return total;
}

/** Bilme yüzdesi (0-100). Hiç cevap yoksa null. */
export function successRate(value: Tally): number | null {
  const count = answerCount(value);
  return count === 0 ? null : Math.round((value.known / count) * 100);
}

export const UNITS = [
  { id: "hour", name: "Saatlik", range: "Son 24 saat", count: 24 },
  { id: "day", name: "Günlük", range: "Son 14 gün", count: 14 },
  { id: "week", name: "Haftalık", range: "Son 12 hafta", count: 12 },
] as const;

export type UnitId = (typeof UNITS)[number]["id"];

export type Period = Tally & {
  start: Date;
  /** Bu aralıkta cevaplanan farklı kart sayısı. */
  cards: number;
};

function startOf(unit: UnitId, now: Date, ago: number): Date {
  if (unit === "hour") {
    const hour = new Date(now);
    hour.setMinutes(0, 0, 0);
    return new Date(hour.getTime() - ago * 3_600_000);
  }
  // Hafta pazartesi başlar. Gün hesabı Date'e bırakılır; saat değişiminde kaymaz.
  const back = unit === "day" ? ago : ((now.getDay() + 6) % 7) + ago * 7;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
}

/** Eskiden yeniye, sonuncusu şu anki saat, gün ya da hafta. Boş aralıklar da gelir. */
export function periods(cards: Card[], unit: UnitId, now: Date): Period[] {
  const count = UNITS.find(({ id }) => id === unit)!.count;
  const result: Period[] = Array.from({ length: count }, (_, i) => ({
    start: startOf(unit, now, count - 1 - i),
    known: 0,
    missed: 0,
    cards: 0,
  }));
  for (const card of cards) {
    const touched = new Set<Period>();
    for (const answer of card.answers ?? []) {
      const time = Math.abs(answer) * 1000;
      const period = result.findLast(({ start }) => start.getTime() <= time);
      if (!period) continue;
      period[answer > 0 ? "known" : "missed"]++;
      touched.add(period);
    }
    for (const period of touched) period.cards++;
  }
  return result;
}

const RECENT = 5;

/**
 * Son 5 cevabının en az yarısı "Bilemedim" olan kartlar, en zoru başta.
 * Yalnızca son cevaplara baktığı için öğrenilen kart listeden çıkar.
 */
export function strugglingCards(cards: Card[]): Card[] {
  return cards
    .map((card) => {
      const recent = (card.answers ?? []).slice(-RECENT);
      const missed = recent.filter((answer) => answer < 0).length;
      return { card, missed, rate: recent.length ? missed / recent.length : 0 };
    })
    .filter(({ rate }) => rate >= 0.5)
    .sort((a, b) => b.rate - a.rate || b.missed - a.missed)
    .map(({ card }) => card);
}
