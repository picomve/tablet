import type { Card, Group } from "./cards";
import { strugglingCards } from "./stats";

export type Round = {
  queue: Card[];
  index: number;
  /** Kartın şu an görünen yüzü. */
  side: "front" | "back";
  /** Bu kartın arkası en az bir kez görüldü mü? Görülmeden cevap verilemez. */
  seen: boolean;
  missed: Card[];
};

export function startRound(cards: Card[]): Round {
  return { queue: cards, index: 0, side: "front", seen: false, missed: [] };
}

export function isFinished(round: Round): boolean {
  return round.index >= round.queue.length;
}

export function flip(round: Round): Round {
  if (isFinished(round)) return round;
  return {
    ...round,
    side: round.side === "front" ? "back" : "front",
    seen: true,
  };
}

export function answer(round: Round, known: boolean): Round {
  if (isFinished(round) || !round.seen) return round;
  const card = round.queue[round.index];
  return {
    ...round,
    index: round.index + 1,
    side: "front",
    seen: false,
    missed: known ? round.missed : [...round.missed, card],
  };
}

/** Fisher-Yates; verilen diziyi değiştirmez. */
export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export const ROUND_SIZE = 20;
/** Yeni kartlara yer kalsın diye bir turda en çok bu kadar tekrar olur. */
const MAX_WEAK = 8;
const MAX_REVIEW = 4;
const DAY = 86_400;

/** Büyük gruplar kısa turla, küçükler baştan sona oynanır. */
export function playHref(group: Group): string {
  return `/oyna?id=${group.id}${group.cards.length > ROUND_SIZE ? "&tur=1" : ""}`;
}

/**
 * Sıradaki kısa turun kartları: zorlanılanlar, en az bir gün önce bilinenler ve
 * yeniler. Yer kalırsa diğerleriyle dolar. Tekrarlarda en uzun süredir görülmeyen öndedir.
 */
export function shortRound(cards: Card[], now: Date): Card[] {
  const last = (card: Card) => card.answers?.at(-1) ?? 0;
  const seen = (card: Card) => Math.abs(last(card));
  const struggling = new Set(strugglingCards(cards));
  const fresh = cards.filter((card) => seen(card) === 0);
  const old = cards.filter((card) => seen(card) > 0).sort((a, b) => seen(a) - seen(b));
  const weak = old.filter((card) => struggling.has(card) || last(card) < 0);
  const known = old.filter((card) => !weak.includes(card));
  const due = known.filter((card) => seen(card) <= now.getTime() / 1000 - DAY);

  const picked = new Set([...weak.slice(0, MAX_WEAK), ...due.slice(0, MAX_REVIEW)]);
  for (const card of [...fresh, ...weak, ...known]) {
    if (picked.size >= ROUND_SIZE) break;
    picked.add(card);
  }
  return [...picked];
}
