"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { Group } from "@/lib/cards";
import { isText } from "@/lib/recite";
import { dayLabel, dueCards, INTERVALS, nextReview, reviewOf } from "@/lib/review";
import { Icon } from "./icons";
import { ReminderRow } from "./reminder";
import { buttonStyles } from "./ui";

function subscribeDay(listener: () => void) {
  window.addEventListener("focus", listener);
  document.addEventListener("visibilitychange", listener);
  return () => {
    window.removeEventListener("focus", listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

/** Bugün. Uygulama geceden açık kaldıysa geri dönünce yenilenir. */
export function useToday(): Date {
  const time = useSyncExternalStore(
    subscribeDay,
    () => new Date().setHours(0, 0, 0, 0),
    () => 0,
  );
  return new Date(time);
}

const capitalize = (text: string) => text[0].toLocaleUpperCase("tr") + text.slice(1);

function ReviewLink({ group }: { group: Group }) {
  return (
    <Link
      href={`/oyna?id=${group.id}&bolum=tekrar`}
      aria-label={`Tekrar et: ${group.name}`}
      className={buttonStyles.primary}
    >
      <Icon name="play" className="size-4" /> Tekrar et
    </Link>
  );
}

/** Ana sayfa: günü gelen metinler, ardından sıradakiler. */
export function HomeReviews({ groups }: { groups: Group[] }) {
  const today = useToday();
  const items = groups
    .filter(isText)
    .flatMap((group) => {
      const next = nextReview(group.cards);
      return next ? [{ group, next, due: dueCards(group.cards, today).length }] : [];
    })
    .sort((a, b) => a.next.getTime() - b.next.getTime());
  if (items.length === 0) return null;
  const waiting = items.filter(({ due }) => due > 0).length;

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-2xl font-semibold tracking-tight">Tekrarlar</h2>
        <p className="text-sm text-muted">
          {waiting > 0 ? `Bugün ${waiting} metin seni bekliyor` : "Bugünlük tekrar yok"}
        </p>
      </div>
      <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
        {items.map(({ group, next, due }) => (
          <li key={group.id} className="flex min-h-16 items-center justify-between gap-4 px-4 py-3">
            <div className="min-w-0">
              <Link
                href={`/grup?id=${group.id}`}
                className="font-semibold break-words hover:text-accent"
              >
                {group.name}
              </Link>
              <p className="text-sm text-muted">
                {due > 0
                  ? `${due} bölümün tekrar günü geldi`
                  : `Sıradaki tekrar ${dayLabel(next, today)}`}
              </p>
            </div>
            {due > 0 && <ReviewLink group={group} />}
          </li>
        ))}
      </ul>
      <ReminderRow />
    </section>
  );
}

/** Metin sayfasının altı: her bölümün hangi aralıkta olduğu. */
export function TextReviews({ group }: { group: Group }) {
  const today = useToday();
  const rows = group.cards.flatMap((card, index) => {
    const review = reviewOf(card);
    return review ? [{ id: card.id, index, ...review }] : [];
  });
  const due = dueCards(group.cards, today).length;

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <h2 className="text-2xl font-semibold tracking-tight">Tekrarlar</h2>
        {due > 0 && <ReviewLink group={group} />}
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed border-line p-6 text-muted">
          Bir bölümü çalışınca ilk tekrarı ertesi güne kurulur. Bildikçe aralık açılır:{" "}
          {INTERVALS.slice(0, 5).join(", ")} gün…
        </p>
      ) : (
        <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
          {rows.map(({ id, index, step, due: day }) => (
            <li
              key={id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3"
            >
              <p className="font-semibold">
                {index + 1}. bölüm
                <span
                  className={`ml-3 text-sm font-normal ${day <= today ? "text-accent" : "text-muted"}`}
                >
                  {capitalize(dayLabel(day, today))}
                </span>
              </p>
              <p className="sr-only">
                {step} tekrar yapıldı, şimdiki aralık {INTERVALS[step]} gün.
              </p>
              <ol aria-hidden className="flex gap-1 text-xs font-semibold tabular-nums">
                {INTERVALS.map((days, i) => (
                  <li
                    key={days}
                    className={`grid h-6 min-w-7 place-items-center rounded px-1 ${
                      i < step
                        ? "bg-accent text-on-accent"
                        : i === step
                          ? "bg-soft outline-2 -outline-offset-2 outline-accent"
                          : "bg-soft text-muted"
                    }`}
                  >
                    {days}
                  </li>
                ))}
              </ol>
            </li>
          ))}
        </ul>
      )}
      {rows.length > 0 && (
        <p className="mt-2 text-sm text-muted">
          Sayılar tekrarlar arasındaki gündür. Takılırsan o bölüm 1 günden yeniden başlar.
        </p>
      )}
    </section>
  );
}
