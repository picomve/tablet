"use client";

import Link from "next/link";
import type { Data, Group } from "@/lib/cards";
import { playHref } from "@/lib/play";
import { isText } from "@/lib/recite";
import { Icon } from "./icons";
import { InstallCard } from "./install";
import { HomeReviews } from "./reviews";
import { DailyActivity } from "./stats-view";
import { StoreGate } from "./store-gate";
import { buttonStyles, toneOf } from "./ui";

export function HomeView() {
  return <StoreGate>{(data) => <Home data={data} />}</StoreGate>;
}

function Home({ data }: { data: Data }) {
  return (
    <main className="page-width flex flex-1 flex-col pt-9">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-widest text-accent">ÇALIŞMA ALANI</p>
          <h1 className="mt-2 text-4xl tracking-tight sm:text-[3.25rem] sm:leading-tight">
            Kart kitaplığım
          </h1>
          <p className="mt-2 text-muted">Kartlarını konuya göre gruplandır.</p>
        </div>
        <p className="flex shrink-0 items-baseline gap-2 rounded-lg bg-soft px-4 py-2.5">
          <span className="text-xl tabular-nums">
            {String(data.groups.length).padStart(2, "0")}
          </span>
          <span className="text-xs font-medium">Grup</span>
        </p>
      </div>

      <InstallCard />
      <HomeReviews groups={data.groups} />

      <section className="mt-8 pb-14">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-semibold tracking-tight">Gruplar</h2>
          {data.groups.length > 0 && (
            <p className="text-right text-sm text-muted max-md:hidden">
              Kartları görmek için bir grup aç
            </p>
          )}
          <Link href="/magaza" className={`${buttonStyles.secondary} md:hidden`}>
            <Icon name="store" className="size-4" /> Mağaza
          </Link>
        </div>
        {data.groups.length === 0 ? (
          <p className="mt-4 rounded-xl border border-dashed border-line p-8 text-muted">
            Henüz grubun yok. Yukarıdaki “Yeni grup” ile ilkini oluştur ya da
            Mağaza’dan hazır bir grup ekle.
          </p>
        ) : (
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.groups.map((group, index) => (
              <Folder key={group.id} group={group} tone={toneOf(index)} />
            ))}
          </ul>
        )}
      </section>
      <DailyActivity cards={data.groups.flatMap((group) => group.cards)} />
    </main>
  );
}

function Folder({ group, tone }: { group: Group; tone: number }) {
  const circle = "grid size-8 place-items-center rounded-full bg-surface text-ink";
  return (
    <li data-tone={tone} className="group/folder relative flex flex-col">
      <svg viewBox="0 0 111 16" className="h-4 w-28 fill-tone-tab" aria-hidden>
        <path d="M0 16V10C0 4.500 4.500 0 10 0h74c3.600 0 7 1.400 9.500 3.800l8.500 8.700c2.300 2.300 5.500 3.500 9 3.500H0Z" />
      </svg>
      <div className="flex min-h-23 flex-1 flex-col justify-between gap-3 rounded-xl rounded-tl-none bg-tone p-4 pt-3">
        <div className="flex items-center justify-between">
          <Icon name="folder" className="size-6" />
          <div className="flex gap-2">
            {group.cards.length > 0 && (
              <Link
                href={playHref(group)}
                aria-label={`Oynat: ${group.name}`}
                title="Oynat"
                className={`${circle} relative z-10 hover:bg-accent hover:text-on-accent`}
              >
                <Icon name="play" className="size-4" />
              </Link>
            )}
            <span
              aria-hidden
              className={`${circle} transition-transform group-hover/folder:translate-x-0.5 motion-reduce:transition-none`}
            >
              <Icon name="arrowRight" className="size-4" />
            </span>
          </div>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="min-w-0 text-lg font-semibold tracking-tight break-words">
            {/* Bağlantı bütün klasörü kaplar. */}
            <Link
              href={`/grup?id=${group.id}`}
              className="outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-2 focus-visible:after:outline-accent"
            >
              {group.name}
            </Link>
          </h3>
          <p className="shrink-0 text-sm text-muted">
            {group.cards.length} {isText(group) ? "bölüm" : "kart"}
          </p>
        </div>
      </div>
    </li>
  );
}
