"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { groupLang, recordAnswer, type Card, type Group } from "@/lib/cards";
import { pickForm, TENSES, verbForms } from "@/lib/french-verbs";
import {
  answer,
  flip,
  isFinished,
  ROUND_SIZE,
  shortRound,
  shuffle,
  startRound,
} from "@/lib/play";
import { speak } from "@/lib/speech";
import { isText } from "@/lib/recite";
import { strugglingCards } from "@/lib/stats";
import { ConjugationDialog } from "./conjugation-dialog";
import { GroupBand } from "./group-band";
import { GroupMissing } from "./group-view";
import { Icon } from "./icons";
import { ReciteSession } from "./recite-view";
import { SpeakIcon, useCanSpeak, VoiceNotice } from "./speech";
import { StoreGate } from "./store-gate";
import { buttonStyles, toneOf, useSave } from "./ui";

/** Adresteki adlar: kısa tur, yalnızca zorlanılanlar, bütün grup karışık. */
const MODES = ["tur", "zor", "karistir"] as const;
type Mode = (typeof MODES)[number] | "hepsi";

/** Modun o anki kartları, oynanacak sırayla. */
function deal(mode: Mode, cards: Card[]): Card[] {
  if (mode === "tur") return shuffle(shortRound(cards, new Date()));
  if (mode === "zor") return strugglingCards(cards);
  return mode === "karistir" ? shuffle(cards) : cards;
}

export function PlayView() {
  const params = useSearchParams();
  const id = params.get("id");
  const mode = MODES.find((name) => params.get(name) === "1") ?? "hepsi";

  return (
    <StoreGate>
      {(data) => {
        const index = data.groups.findIndex((g) => g.id === id);
        if (index < 0) return <GroupMissing />;
        if (isText(data.groups[index])) {
          const part = params.get("bolum");
          return (
            <ReciteSession
              key={`${id}:${part}`}
              group={data.groups[index]}
              tone={toneOf(index)}
              start={part}
            />
          );
        }
        return (
          <Session
            key={`${id}:${mode}`}
            group={data.groups[index]}
            tone={toneOf(index)}
            mode={mode}
          />
        );
      }}
    </StoreGate>
  );
}

function Session({ group, tone, mode }: { group: Group; tone: number; mode: Mode }) {
  const again = (cards: Card[]) => startRound(mode === "karistir" ? shuffle(cards) : cards);
  // Cevap verdikçe seçilecek kartlar değişir; tur başındaki liste sabit kalır.
  const [deck] = useState(() => deal(mode, group.cards));
  const [round, setRound] = useState(() => startRound(deck));
  const { save, saveError } = useSave();
  const finished = isFinished(round);
  const total = round.queue.length;

  function onAnswer(known: boolean) {
    if (finished || !round.seen) return;
    const { id } = round.queue[round.index];
    save((data) => recordAnswer(data, group.id, id, known));
    setRound(answer(round, known));
  }
  const answerByKey = useEffectEvent(onAnswer);

  useEffect(() => {
    if (finished) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) {
        return;
      }
      // Çekim tablosu açıkken kart arkada kalır, cevap verilmesin.
      if (document.querySelector("dialog[open]")) return;
      if (event.key === " " || event.key === "Enter") {
        // Odaktaki düğme ya da bağlantı tuşu zaten kendisi işler.
        if ((event.target as Element).closest("button, a")) return;
        event.preventDefault();
        setRound(flip);
      } else if (event.key === "ArrowLeft") {
        answerByKey(false);
      } else if (event.key === "ArrowRight") {
        answerByKey(true);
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
      {saveError}
      {total === 0 ? (
        <Empty groupId={group.id} onlyHard={mode === "zor"} />
      ) : finished ? (
        <Result
          total={total}
          missed={round.missed}
          group={group}
          short={mode === "tur"}
          onRetry={() => setRound(again(round.missed))}
          onNext={() =>
            setRound(mode === "tur" ? startRound(deal(mode, group.cards)) : again(deck))
          }
        />
      ) : (
        <>
          <CardFace
            // Yeni kart baştan çizilir; yoksa dönerken cevabı görünürdü.
            key={round.index}
            card={round.queue[round.index]}
            number={round.index + 1}
            lang={groupLang(group)}
            side={round.side}
            seen={round.seen}
            onFlip={() => setRound(flip)}
          />
          {round.seen ? (
            <div key="answer" className="grid grid-cols-2 gap-3">
              <button
                className={`${buttonStyles.secondary} min-h-14! text-base! text-miss!`}
                onClick={() => onAnswer(false)}
              >
                <Key>←</Key> Bilemedim
              </button>
              <button
                className={`${buttonStyles.secondary} min-h-14! text-base! text-know!`}
                onClick={() => onAnswer(true)}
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
  lang,
  side,
  seen,
  onFlip,
}: {
  card: Card;
  number: number;
  lang: string | null;
  side: "front" | "back";
  seen: boolean;
  onFlip: () => void;
}) {
  const audible = useCanSpeak(lang);
  const forms = lang?.startsWith("fr") ? verbForms(card.front) : null;
  // Fiil her çıktığında başka bir çekimiyle gelir; kart ekrandayken değişmez.
  const [form] = useState(() => forms && pickForm(forms));
  const [showForms, setShowForms] = useState(false);
  const tense = form && TENSES.find(({ id }) => id === form.tense);
  const spoken = form ? [card.front, form.spoken] : [card.front];

  function onListen() {
    if (lang && audible) speak(spoken, lang);
  }
  const listen = useEffectEvent(onListen);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
      if (document.querySelector("dialog[open]")) return;
      if (event.key.toLowerCase() === "d") listen();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const face = "flip-face flex flex-col overflow-y-auto rounded-2xl border p-5 pb-18";
  const top = "flex items-center justify-between text-sm font-semibold text-accent";
  const badge = "rounded-full px-2 py-0.5 text-xs text-ink tabular-nums";
  const text = "block break-words whitespace-pre-line";
  const label = String(number).padStart(2, "0");
  const pill =
    "inline-flex min-h-10 items-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-accent active:bg-soft";

  return (
    <>
      <div className="empty:hidden">
        <VoiceNotice lang={lang} />
      </div>
      <div className="relative min-h-80 w-full flex-1 sm:max-h-112">
        <button
          type="button"
          aria-label="Kartı çevir"
          onClick={onFlip}
          className="flip-scene absolute inset-0 block rounded-2xl"
        >
          <span className="flip-card absolute inset-0 block" data-side={side}>
            <span className={`${face} border-line bg-surface`}>
              <span className={top}>
                önü <span className={`${badge} bg-soft`}>{label}</span>
              </span>
              <span className="m-auto max-w-full py-2 text-center">
                <span className={`${text} ${textSize(card.front)}`}>{card.front}</span>
                {form && (
                  <span className={`${text} mt-4 text-xl text-accent sm:text-2xl`}>
                    {form.text}
                  </span>
                )}
              </span>
            </span>
            <span className={`${face} flip-face-back border-tone-tab bg-tone`}>
              <span className={top}>
                arkası <span className={`${badge} bg-surface`}>{label}</span>
              </span>
              <span className="m-auto max-w-full py-2 text-center">
                <span className={`${text} ${textSize(card.back)}`}>{card.back}</span>
                {form && tense && (
                  <>
                    <span className={`${text} mt-4 text-xl text-accent sm:text-2xl`}>
                      {form.turkish}
                    </span>
                    <span className="mt-1 block text-sm text-muted">
                      {tense.name} ({tense.french})
                    </span>
                  </>
                )}
              </span>
            </span>
          </span>
        </button>
        {/* Kart bir düğme olduğu için bunlar içinde değil, üstünde durur. */}
        <div className="pointer-events-none absolute inset-x-4 bottom-4 flex flex-wrap justify-center gap-2 *:pointer-events-auto">
          {lang && audible && (
            <button type="button" className={pill} onClick={onListen}>
              <SpeakIcon texts={spoken} className="size-4.5" /> Dinle <Key>D</Key>
            </button>
          )}
          {forms && seen && (
            <button type="button" className={pill} onClick={() => setShowForms(true)}>
              <Icon name="list" className="size-4.5" /> Çekimler
            </button>
          )}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {side === "front"
          ? `Ön: ${card.front}${form ? `, ${form.text}` : ""}`
          : `Arka: ${card.back}${form ? `, ${form.turkish}` : ""}`}
      </p>
      {showForms && forms && lang && (
        <ConjugationDialog
          verb={card.front}
          forms={forms}
          lang={lang}
          onClose={() => setShowForms(false)}
        />
      )}
    </>
  );
}

function Empty({ groupId, onlyHard }: { groupId: string; onlyHard: boolean }) {
  return (
    <div className="my-auto text-center">
      <h1 className="text-3xl font-semibold tracking-tight">
        {onlyHard ? "Şu an zorlandığın kart yok" : "Bu grupta kart yok"}
      </h1>
      <Link href={`/grup?id=${groupId}`} className={`${buttonStyles.primary} mt-6`}>
        {onlyHard ? "Gruba dön" : "Kart ekle"}
      </Link>
    </div>
  );
}

function Result({
  total,
  missed,
  group,
  short,
  onRetry,
  onNext,
}: {
  total: number;
  missed: Card[];
  group: Group;
  /** Kısa turda baştan oynamak yerine sıradaki kartlar gelir. */
  short: boolean;
  onRetry: () => void;
  onNext: () => void;
}) {
  const allKnown = missed.length === 0;
  const seen = group.cards.filter((card) => card.answers?.length).length;
  return (
    <div className="flex flex-col gap-6">
      <div role="status">
        <h1 className="text-4xl tracking-tight">
          {allKnown ? "Hepsini bildin" : `${total} karttan ${total - missed.length} tanesini bildin`}
        </h1>
        {!allKnown && (
          <p className="mt-2 text-muted">Bilemediklerini bir kez daha dene.</p>
        )}
        {short && (
          <p className="mt-2 text-muted tabular-nums">
            {seen === group.cards.length
              ? `Gruptaki ${seen} kartın hepsini en az bir kez gördün.`
              : `Gruptaki ${group.cards.length} karttan ${seen} tanesini gördün.`}
          </p>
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
          onClick={onNext}
          autoFocus={allKnown}
        >
          {short ? `Sıradaki ${Math.min(ROUND_SIZE, group.cards.length)} kart` : "Baştan oyna"}
        </button>
        <Link href={`/grup?id=${group.id}`} className={buttonStyles.secondary}>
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
