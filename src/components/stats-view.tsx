"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import type { Card, Group } from "@/lib/cards";
import { playHref } from "@/lib/play";
import { isText } from "@/lib/recite";
import {
  answerCount,
  periods,
  strugglingCards,
  successRate,
  tally,
  UNITS,
  type Period,
  type Tally,
  type UnitId,
} from "@/lib/stats";
import { ColumnChart } from "./column-chart";
import { GroupBand } from "./group-band";
import { GroupMissing } from "./group-view";
import { Icon } from "./icons";
import { StoreGate } from "./store-gate";
import { buttonStyles, toneOf } from "./ui";

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat("tr-TR", options);
  return (date: Date) => formatter.format(date);
};
const shortDay = format({ day: "numeric", month: "short" });
const longDay = format({ day: "numeric", month: "long" });
const fullDay = format({ day: "numeric", month: "long", weekday: "long" });
const clock = format({ hour: "2-digit", minute: "2-digit" });
const number = (value: number) => value.toLocaleString("tr-TR");

export function tallyText({ known, missed }: Tally) {
  return `${number(known)} bildin, ${number(missed)} bilemedin`;
}

function tickOf(unit: UnitId, { start }: Period) {
  return unit === "hour" ? clock(start) : shortDay(start);
}

function titleOf(unit: UnitId, { start }: Period, now: Date) {
  const sameDay = start.toDateString() === now.toDateString();
  if (unit === "hour") {
    const end = new Date(start.getTime() + 3_600_000);
    return `${sameDay ? "Bugün" : "Dün"} ${clock(start)}–${clock(end)}`;
  }
  if (unit === "day") return sameDay ? "Bugün" : fullDay(start);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  return end >= now || sameDay ? "Bu hafta" : `${longDay(start)} – ${longDay(end)}`;
}

/** Ana sayfadaki özet: bütün gruplarda gün gün kaç kart çalışıldığı. */
export function DailyActivity({ cards }: { cards: Card[] }) {
  const [now] = useState(() => new Date());
  const total = tally(cards);
  if (answerCount(total) === 0) return null;

  const days = periods(cards, "day", now);
  const top = Math.max(...days.map((day) => day.cards));
  const max = [4, 10, 20, 50, 100, 200, 500].find((step) => step >= top) ?? top + (top % 2);
  return (
    <section className="pb-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="text-2xl font-semibold tracking-tight">Çalışma geçmişin</h2>
        <p className="text-sm text-muted">Son 14 gün</p>
      </div>
      <div className="mt-4 rounded-xl border border-line bg-surface p-5">
        <ColumnChart
          label={`Son 14 günde çalışılan kartlar. ${days
            .filter((day) => day.cards > 0)
            .map((day) => `${titleOf("day", day, now)}: ${day.cards}`)
            .join(", ")}`}
          columns={days.map((day) => ({
            key: day.start.getTime(),
            tick: tickOf("day", day),
            title: titleOf("day", day, now),
            value: `${number(day.cards)} kart`,
            detail: answerCount(day) ? tallyText(day) : undefined,
            parts: [{ className: "bg-accent", value: day.cards }],
          }))}
          max={max}
          axis={[number(max), number(max / 2), "0"]}
          tickEvery={2}
        />
      </div>
    </section>
  );
}

export function StatsView() {
  const id = useSearchParams().get("id");
  return (
    <StoreGate>
      {(data) => {
        const index = data.groups.findIndex((g) => g.id === id);
        if (index < 0) return <GroupMissing />;
        return <GroupStats group={data.groups[index]} tone={toneOf(index)} />;
      }}
    </StoreGate>
  );
}

function GroupStats({ group, tone }: { group: Group; tone: number }) {
  const total = tally(group.cards);
  const studied = group.cards.filter((card) => card.answers?.length).length;
  return (
    <>
      <GroupBand
        tone={tone}
        title={group.name}
        backHref={`/grup?id=${group.id}`}
        backLabel="Gruba dön"
      />
      <main className="page-width py-7">
        <h1 className="text-2xl font-semibold tracking-tight">İstatistikler</h1>
        {answerCount(total) === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-line p-8">
            <p className="text-muted">
              Henüz cevap yok. Oynadıkça “Bildim” ve “Bilemedim” cevapların burada birikir.
            </p>
            {group.cards.length > 0 && (
              <Link href={playHref(group)} className={`${buttonStyles.primary} mt-4`}>
                <Icon name="play" className="size-4" /> Oynat
              </Link>
            )}
          </div>
        ) : (
          <>
            <dl className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Tile label="Bilme oranı" value={`%${successRate(total)}`} />
              <Tile
                label="Çalışılan kart"
                value={`${number(studied)} / ${number(group.cards.length)}`}
              />
              <Tile
                label="Toplam cevap"
                value={number(answerCount(total))}
                detail={tallyText(total)}
                className="max-sm:col-span-2"
              />
            </dl>
            <RateChart cards={group.cards} />
            <Struggling group={group} />
          </>
        )}
      </main>
    </>
  );
}

function Tile({
  label,
  value,
  detail,
  className = "",
}: {
  label: string;
  value: string;
  detail?: string;
  className?: string;
}) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-4 ${className}`}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 text-3xl font-semibold tracking-tight">{value}</dd>
      {detail && <dd className="mt-1 text-sm text-muted">{detail}</dd>}
    </div>
  );
}

const TICK_EVERY: Record<UnitId, number> = { hour: 3, day: 2, week: 2 };

function RateChart({ cards }: { cards: Card[] }) {
  const [now] = useState(() => new Date());
  const [unit, setUnit] = useState<UnitId>("day");
  const list = periods(cards, unit, now);
  const answered = list.filter((period) => answerCount(period) > 0);
  const { range } = UNITS.find(({ id }) => id === unit)!;

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">
          Bilme oranın <span className="text-sm font-normal text-muted">{range}</span>
        </h2>
        <div role="group" aria-label="Zaman aralığı" className="flex rounded-lg bg-soft p-1">
          {UNITS.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === unit}
              onClick={() => setUnit(id)}
              className={`min-h-9 rounded-md px-3 text-sm font-semibold transition-colors ${
                id === unit ? "bg-surface text-ink" : "text-muted hover:text-ink"
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>
      <div className="mt-4 rounded-xl border border-line bg-surface p-5">
        {answered.length === 0 ? (
          <p className="py-10 text-center text-muted">Bu aralıkta cevap yok.</p>
        ) : (
          <>
            <ColumnChart
              // Aralık değişince önceki seçili sütun kalmasın.
              key={unit}
              label={`${range} için bilme oranı grafiği. Sayılar aşağıdaki tabloda.`}
              columns={list.map((period) => {
                const count = answerCount(period);
                return {
                  key: period.start.getTime(),
                  tick: tickOf(unit, period),
                  title: titleOf(unit, period, now),
                  value: count ? `%${successRate(period)} bildin` : "Cevap yok",
                  detail: count ? tallyText(period) : undefined,
                  parts: [
                    { className: "bg-chart-know", value: count && period.known / count },
                    { className: "bg-chart-miss", value: count && period.missed / count },
                  ],
                };
              })}
              max={1}
              axis={["%100", "%50", "%0"]}
              tickEvery={TICK_EVERY[unit]}
            />
            <div className="mt-4 flex gap-4 text-sm text-muted">
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-sm bg-chart-know" /> Bildin
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-sm bg-chart-miss" /> Bilemedin
              </span>
            </div>
            <details className="mt-4 border-t border-line pt-3 text-sm">
              <summary className="w-fit cursor-pointer font-semibold">Tablo olarak göster</summary>
              <table className="mt-3 w-full text-left tabular-nums">
                <thead className="text-muted">
                  <tr>
                    <th className="py-1.5 font-medium">Zaman</th>
                    <th className="py-1.5 text-right font-medium">Bildin</th>
                    <th className="py-1.5 text-right font-medium">Bilemedin</th>
                    <th className="py-1.5 text-right font-medium">Oran</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {answered.toReversed().map((period) => (
                    <tr key={period.start.getTime()}>
                      <td className="py-1.5">{titleOf(unit, period, now)}</td>
                      <td className="py-1.5 text-right">{number(period.known)}</td>
                      <td className="py-1.5 text-right">{number(period.missed)}</td>
                      <td className="py-1.5 text-right">%{successRate(period)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </>
        )}
      </div>
    </section>
  );
}

const SHOWN = 10;

function Struggling({ group }: { group: Group }) {
  const cards = strugglingCards(group.cards);
  const text = isText(group);
  const unit = text ? "bölüm" : "kart";
  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">En çok zorlandıkların</h2>
        {cards.length > 0 && !text && (
          <Link href={`/oyna?id=${group.id}&zor=1`} className={buttonStyles.primary}>
            <Icon name="play" className="size-4" /> Zorlandıklarımı oynat ({cards.length})
          </Link>
        )}
      </div>
      <p className="mt-2 text-sm text-muted">
        {cards.length > 0
          ? `Son 5 cevabının en az yarısını bilemediğin ${text ? "bölümler" : "kartlar"}. Bildikçe listeden çıkarlar.`
          : `Şu an zorlandığın ${unit} yok.`}
      </p>
      {cards.length > 0 && (
        <ul className="mt-4 divide-y divide-line rounded-xl border border-line bg-surface">
          {cards.slice(0, SHOWN).map((card) => (
            <li
              key={card.id}
              className="grid grid-cols-2 gap-x-4 gap-y-1 px-5 py-3 sm:grid-cols-[1fr_1fr_auto]"
            >
              <span className="min-w-0 font-semibold break-words whitespace-pre-line">
                {card.front}
              </span>
              <span className="min-w-0 break-words whitespace-pre-line">{card.back}</span>
              <span className="text-sm text-muted max-sm:col-span-2">
                {tallyText(tally([card]))}
              </span>
            </li>
          ))}
        </ul>
      )}
      {cards.length > SHOWN && (
        <p className="mt-2 text-sm text-muted">ve {cards.length - SHOWN} {unit} daha</p>
      )}
    </section>
  );
}
