import { expect, it } from "vitest";
import type { Card } from "./cards";
import { dayLabel, dueCards, nextReview, reviewDays, reviewOf } from "./review";

const at = (day: number, hour = 12) => new Date(2027, 0, day, hour);
/** Gün numarası; bilemediyse eksi. */
const card = (...days: number[]): Card => ({
  id: "k",
  front: "a",
  back: "",
  answers: days.map((day) => (Math.sign(day) * at(Math.abs(day)).getTime()) / 1000),
});
const plan = (...days: number[]) => {
  const review = reviewOf(card(...days));
  return review && [review.step, review.due.getMonth() * 31 + review.due.getDate()];
};

it("gününde bildikçe aralık 1, 3, 7, 14 diye açılır", () => {
  expect(plan()).toBeNull();
  expect(plan(1)).toEqual([0, 2]);
  expect(plan(1, 2)).toEqual([1, 5]);
  expect(plan(1, 2, 5)).toEqual([2, 12]);
  expect(plan(1, 2, 5, 12)).toEqual([3, 26]);
});

it("erken çalışma takvimi değiştirmez, geç kalan tekrar yapıldığı günden sayılır", () => {
  expect(plan(1, 1, 1)).toEqual([0, 2]);
  expect(plan(1, 2, 3, 4)).toEqual([1, 5]);
  expect(plan(1, 10)).toEqual([1, 13]);
});

it("bilemeyince ertesi günden yeniden başlar", () => {
  expect(plan(1, 2, 5, -12)).toEqual([0, 13]);
  expect(plan(-1, 1)).toEqual([0, 2]);
});

it("son aralıkta kalır", () => {
  let answers: number[] = [];
  for (let i = 0; i < 12; i++) {
    const due = reviewOf({ ...card(), answers })?.due ?? at(1);
    answers = [...answers, due.getTime() / 1000 + 3600];
  }
  expect(reviewOf({ ...card(), answers })!.step).toBe(6);
});

it("günü gece yarısı gelir", () => {
  const cards = [card(1), card(1, 2), card()];
  expect(dueCards(cards, at(1, 23))).toEqual([]);
  expect(dueCards(cards, at(2, 0))).toEqual([cards[0]]);
  expect(nextReview(cards)).toEqual(at(2, 0));
  expect(nextReview([card()])).toBeNull();
});

it("günü yakınsa sözle, uzaksa tarihle söyler", () => {
  const labels = [1, 3, 4, 10, 30].map((day) => dayLabel(at(day, 0), at(3, 23)));
  expect(labels).toEqual(["bugün", "bugün", "yarın", "7 gün sonra", "30 Ocak"]);
});

it("bildirim için yalnızca metinlerin en yakın günleri çıkar", () => {
  const words = { ...card(1), back: "b" };
  const groups = [[card(1, 2), card(3)], [words], [card()]].map((cards, i) => ({
    id: `g${i}`,
    name: "M",
    cards,
  }));
  expect(reviewDays({ version: 1, groups })).toEqual(["2027-01-04"]);
});
