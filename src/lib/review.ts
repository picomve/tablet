import type { Card, Data } from "./cards";
import { isText } from "./recite";

/**
 * Aralıklı tekrar. Ayrıca bir şey saklanmaz: takvim cevaplardan hesaplanır, böylece
 * eşitlenen cihazlarda aynı çıkar. Her başarılı tekrar bir sonraki aralığa geçirir.
 */
export const INTERVALS = [1, 3, 7, 14, 30, 60, 120];

export type Review = {
  /** Kaç tekrar yapıldı; sıradaki aralık INTERVALS[step]. */
  step: number;
  /** Tekrar günü, yerel saatle gece yarısı. */
  due: Date;
};

const dayOf = (date: Date, add = 0) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + add);

/** Hiç çalışılmadıysa null. */
export function reviewOf(card: Card): Review | null {
  let review: Review | null = null;
  for (const answer of card.answers ?? []) {
    const time = new Date(Math.abs(answer) * 1000);
    let step: number = review?.step ?? 0;
    if (answer < 0) step = 0;
    else if (review) {
      // Günü gelmeden yapılan çalışma takvimi ilerletmez.
      if (time < review.due) continue;
      step = Math.min(step + 1, INTERVALS.length - 1);
    }
    review = { step, due: dayOf(time, INTERVALS[step]) };
  }
  return review;
}

/** Günü gelmiş ya da geçmiş kartlar, kendi sıralarıyla. */
export function dueCards(cards: Card[], now: Date): Card[] {
  return cards.filter((card) => {
    const review = reviewOf(card);
    return review !== null && review.due <= now;
  });
}

/** En yakın tekrar günü. Hiç çalışılmadıysa null. */
export function nextReview(cards: Card[]): Date | null {
  const days = cards.flatMap((card) => reviewOf(card)?.due ?? []);
  return days.length > 0 ? days.reduce((a, b) => (a < b ? a : b)) : null;
}

/** Her metnin sıradaki tekrar günü, "2027-01-04" biçiminde. Bildirim sunucusuna yalnızca bu gider. */
export function reviewDays(data: Data): string[] {
  const two = (value: number) => String(value).padStart(2, "0");
  return data.groups
    .filter(isText)
    .flatMap((group) => nextReview(group.cards) ?? [])
    .map((day) => `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`)
    .sort();
}

const longDay = new Intl.DateTimeFormat("tr-TR", { day: "numeric", month: "long" });

export function dayLabel(day: Date, now: Date): string {
  const left = Math.round((dayOf(day).getTime() - dayOf(now).getTime()) / 86_400_000);
  if (left <= 0) return "bugün";
  if (left === 1) return "yarın";
  return left < 14 ? `${left} gün sonra` : longDay.format(day);
}
