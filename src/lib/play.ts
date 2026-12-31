import type { Card } from "./cards";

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
