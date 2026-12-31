"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import type { Card, Group } from "@/lib/cards";
import { answer, flip, isFinished, shuffle, startRound } from "@/lib/play";
import { GroupMissing } from "./group-view";
import { StoreGate } from "./store-gate";
import { buttonStyles } from "./ui";

export function PlayView() {
  const params = useSearchParams();
  const id = params.get("id");
  const shuffled = params.get("karistir") === "1";

  return (
    <StoreGate>
      {(data) => {
        const group = data.groups.find((g) => g.id === id);
        if (!group) return <GroupMissing />;
        return <Session key={`${group.id}:${shuffled}`} group={group} shuffled={shuffled} />;
      }}
    </StoreGate>
  );
}

function Session({ group, shuffled }: { group: Group; shuffled: boolean }) {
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
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 py-6 sm:py-10">
      <header>
        <div className="flex items-baseline justify-between gap-4">
          <Link
            href={`/grup?id=${group.id}`}
            className="min-w-0 truncate text-muted hover:text-ink"
          >
            ← {group.name}
          </Link>
          {total > 0 && (
            <p className="shrink-0 font-medium tabular-nums">
              {Math.min(round.index + 1, total)} / {total}
            </p>
          )}
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-accent transition-[width] motion-reduce:transition-none"
            style={{ width: total ? `${(round.index / total) * 100}%` : 0 }}
          />
        </div>
      </header>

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
            side={round.side}
            onFlip={() => setRound(flip)}
          />
          {round.seen ? (
            <div key="answer" className="grid grid-cols-2 gap-3">
              <button
                className={`${buttonStyles.secondary} min-h-14! text-lg text-miss!`}
                onClick={() => setRound((r) => answer(r, false))}
              >
                <Key>←</Key> Bilemedim
              </button>
              <button
                className={`${buttonStyles.secondary} min-h-14! text-lg text-know!`}
                onClick={() => setRound((r) => answer(r, true))}
              >
                Bildim <Key>→</Key>
              </button>
            </div>
          ) : (
            <button
              key="reveal"
              className={`${buttonStyles.primary} min-h-14! text-lg`}
              onClick={() => setRound(flip)}
            >
              Arkasını göster <Key>Boşluk</Key>
            </button>
          )}
        </>
      )}
    </main>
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
  return "text-4xl leading-16 sm:text-5xl sm:leading-16";
}

function CardFace({
  card,
  side,
  onFlip,
}: {
  card: Card;
  side: "front" | "back";
  onFlip: () => void;
}) {
  const face =
    "flip-face flex overflow-y-auto rounded-3xl border p-6 font-display font-semibold";
  const text = "m-auto max-w-full text-center break-words";
  return (
    <>
      <button
        type="button"
        aria-label="Kartı çevir"
        onClick={onFlip}
        className="flip-scene relative block min-h-72 w-full flex-1 rounded-3xl sm:max-h-112"
      >
        <span className="flip-card absolute inset-0 block" data-side={side}>
          <span className={`${face} ruled border-line pl-14 [--rule-y:50%]`}>
            <span className={`${text} ${textSize(card.front)}`}>{card.front}</span>
          </span>
          <span className={`${face} flip-face-back border-accent bg-accent text-on-accent`}>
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
      <h1 className="font-display text-3xl font-bold">Bu grupta kart yok</h1>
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
        <h1 className="font-display text-4xl font-bold">
          {allKnown ? "Hepsini bildin" : `${total} karttan ${total - missed.length} tanesini bildin`}
        </h1>
        {!allKnown && (
          <p className="mt-2 text-muted">Bilemediklerini bir kez daha dene.</p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {!allKnown && (
          <button className={buttonStyles.primary} onClick={onRetry} autoFocus>
            Bilemediklerimi oyna ({missed.length})
          </button>
        )}
        <button
          className={allKnown ? buttonStyles.primary : buttonStyles.secondary}
          onClick={onRestart}
          autoFocus={allKnown}
        >
          Baştan oyna
        </button>
        <Link href={`/grup?id=${groupId}`} className={buttonStyles.quiet}>
          Gruba dön
        </Link>
      </div>
      {!allKnown && (
        <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {missed.map((card) => (
            <li key={card.id} className="grid grid-cols-2 gap-4 px-5 py-3">
              <span className="font-semibold break-words">{card.front}</span>
              <span className="break-words text-muted">{card.back}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
