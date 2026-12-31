"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Card, Group } from "@/lib/cards";
import { answer, flip, isFinished, shuffle, startRound } from "@/lib/play";
import { GroupBand } from "./group-band";
import { GroupMissing } from "./group-view";
import { Icon } from "./icons";
import { StoreGate } from "./store-gate";
import { buttonStyles, toneOf } from "./ui";

export function PlayView() {
  const params = useSearchParams();
  const id = params.get("id");
  const shuffled = params.get("karistir") === "1";

  return (
    <StoreGate>
      {(data) => {
        const index = data.groups.findIndex((g) => g.id === id);
        if (index < 0) return <GroupMissing />;
        return (
          <Session
            key={`${id}:${shuffled}`}
            group={data.groups[index]}
            tone={toneOf(index)}
            shuffled={shuffled}
          />
        );
      }}
    </StoreGate>
  );
}

function Session({
  group,
  tone,
  shuffled,
}: {
  group: Group;
  tone: number;
  shuffled: boolean;
}) {
  const deal = (cards: Card[]) => startRound(shuffled ? shuffle(cards) : cards);
  const [round, setRound] = useState(() => deal(group.cards));
  const finished = isFinished(round);
  const total = round.queue.length;

  useEffect(() => {
    if (finished) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return;
      }
      if (event.key === " " || event.key === "Enter") {
        // Odaktaki düğme ya da bağlantı tuşu zaten kendisi işler.
        if ((event.target as Element).closest("button, a")) return;
        event.preventDefault();
        setRound(flip);
      } else if (event.key === "ArrowLeft") {
        setRound((r) => answer(r, false));
      } else if (event.key === "ArrowRight") {
        setRound((r) => answer(r, true));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [finished]);

  return (
    <>
      <GroupBand
        tone={tone}
        title={group.name}
        backHref={`/grup?id=${group.id}`}
        backLabel="Gruba dön"
      >
        {total > 0 && (
          <p className="shrink-0 text-sm font-semibold tabular-nums">
            {Math.min(round.index + 1, total)} / {total}
          </p>
        )}
      </GroupBand>
      <div data-tone={tone} className="h-1 bg-line">
        <div
          className="h-full bg-accent transition-[width] motion-reduce:transition-none"
          style={{ width: total ? `${(round.index / total) * 100}%` : 0 }}
        />
      </div>
      <main
        data-tone={tone}
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 py-6 sm:py-10"
      >
      {total === 0 ? (
        <Empty groupId={group.id} />
      ) : finished ? (
        <Result
          total={total}
          missed={round.missed}
          groupId={group.id}
          onRetry={() => setRound(deal(round.missed))}
          onRestart={() => setRound(deal(group.cards))}
        />
      ) : (
        <>
          <CardFace
            // Yeni kart baştan çizilir; yoksa dönerken cevabı görünürdü.
            key={round.index}
            card={round.queue[round.index]}
            number={round.index + 1}
            side={round.side}
            onFlip={() => setRound(flip)}
          />
          {round.seen ? (
            <div key="answer" className="grid grid-cols-2 gap-3">
              <button
                className={`${buttonStyles.secondary} min-h-14! text-base! text-miss!`}
                onClick={() => setRound((r) => answer(r, false))}
              >
                <Key>←</Key> Bilemedim
              </button>
              <button
                className={`${buttonStyles.secondary} min-h-14! text-base! text-know!`}
                onClick={() => setRound((r) => answer(r, true))}
              >
                Bildim <Key>→</Key>
              </button>
            </div>
          ) : (
            <button
              key="reveal"
              className={`${buttonStyles.primary} min-h-14! text-base!`}
              onClick={() => setRound(flip)}
            >
              Arkasını göster <Key>Boşluk</Key>
            </button>
          )}
        </>
      )}
      </main>
    </>
  );
}

/** Klavye ipucu; yalnızca fare kullanılan cihazlarda görünür. */
function Key({ children }: { children: string }) {
  return (
    <kbd
      aria-hidden
      className="hidden rounded border border-current/40 px-1.5 font-sans text-xs pointer-fine:inline"
    >
      {children}
    </kbd>
  );
}

function textSize(text: string) {
  if (text.length > 120) return "text-lg sm:text-xl";
  if (text.length > 40) return "text-2xl sm:text-3xl";
  return "text-4xl sm:text-5xl";
}

function CardFace({
  card,
  number,
  side,
  onFlip,
}: {
  card: Card;
  number: number;
  side: "front" | "back";
  onFlip: () => void;
}) {
  const face = "flip-face flex flex-col overflow-y-auto rounded-2xl border p-5";
  const top = "flex items-center justify-between text-sm font-semibold text-accent";
  const badge = "rounded-full px-2 py-0.5 text-xs text-ink tabular-nums";
  const text = "m-auto max-w-full py-4 text-center break-words whitespace-pre-line";
  const label = String(number).padStart(2, "0");
  return (
    <>
      <button
        type="button"
        aria-label="Kartı çevir"
        onClick={onFlip}
        className="flip-scene relative block min-h-72 w-full flex-1 rounded-2xl sm:max-h-112"
      >
        <span className="flip-card absolute inset-0 block" data-side={side}>
          <span className={`${face} border-line bg-surface`}>
            <span className={top}>
              önü <span className={`${badge} bg-soft`}>{label}</span>
            </span>
            <span className={`${text} ${textSize(card.front)}`}>{card.front}</span>
          </span>
          <span className={`${face} flip-face-back border-tone-tab bg-tone`}>
            <span className={top}>
              arkası <span className={`${badge} bg-surface`}>{label}</span>
            </span>
            <span className={`${text} ${textSize(card.back)}`}>{card.back}</span>
          </span>
        </span>
      </button>
      <p aria-live="polite" className="sr-only">
        {side === "front" ? `Ön: ${card.front}` : `Arka: ${card.back}`}
      </p>
    </>
  );
}

function Empty({ groupId }: { groupId: string }) {
  return (
    <div className="my-auto text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Bu grupta kart yok</h1>
      <Link href={`/grup?id=${groupId}`} className={`${buttonStyles.primary} mt-6`}>
        Kart ekle
      </Link>
    </div>
  );
}

function Result({
  total,
  missed,
  groupId,
  onRetry,
  onRestart,
}: {
  total: number;
  missed: Card[];
  groupId: string;
  onRetry: () => void;
  onRestart: () => void;
}) {
  const allKnown = missed.length === 0;
  return (
    <div className="flex flex-col gap-6">
      <div role="status">
        <h1 className="text-4xl tracking-tight">
          {allKnown ? "Hepsini bildin" : `${total} karttan ${total - missed.length} tanesini bildin`}
        </h1>
        {!allKnown && (
          <p className="mt-2 text-muted">Bilemediklerini bir kez daha dene.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {!allKnown && (
          <button className={buttonStyles.primary} onClick={onRetry} autoFocus>
            <Icon name="play" className="size-4" /> Bilemediklerimi oyna ({missed.length})
          </button>
        )}
        <button
          className={allKnown ? buttonStyles.primary : buttonStyles.secondary}
          onClick={onRestart}
          autoFocus={allKnown}
        >
          Baştan oyna
        </button>
        <Link href={`/grup?id=${groupId}`} className={buttonStyles.secondary}>
          Gruba dön
        </Link>
      </div>
      {!allKnown && (
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {missed.map((card) => (
            <li key={card.id} className="grid grid-cols-2 gap-4 px-5 py-3">
              <span className="font-semibold break-words whitespace-pre-line">{card.front}</span>
              <span className="break-words whitespace-pre-line text-muted">{card.back}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
