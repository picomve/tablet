"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { groupLang, recordAnswer, type Group } from "@/lib/cards";
import { checkTyped, nextPart, partSteps, wholeStep, type Step } from "@/lib/recite";
import { speak } from "@/lib/speech";
import { tally } from "@/lib/stats";
import { GroupBand } from "./group-band";
import { Icon } from "./icons";
import { SpeakIcon, SpeechError, useCanSpeak } from "./speech";
import { tallyText } from "./stats-view";
import { buttonStyles, fieldStyles, useSave } from "./ui";

/** Bölüm sırası ya da metnin tamamı. */
type Target = number | "whole";

/** Grup sayfasının metin hali: bölümler ve nereden devam edileceği. */
export function TextParts({ group }: { group: Group }) {
  const next = nextPart(group.cards);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <div className="flex items-baseline gap-3">
          <h2 className="text-2xl font-semibold tracking-tight">Metin</h2>
          <p className="text-sm text-muted">{group.cards.length} bölüm</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/istatistik?id=${group.id}`} className={buttonStyles.secondary}>
            <Icon name="chart" className="size-4" /> İstatistikler
          </Link>
          <Link
            href={`/oyna?id=${group.id}&bolum=hepsi`}
            className={next < 0 ? buttonStyles.primary : buttonStyles.secondary}
          >
            Baştan sona yaz
          </Link>
          {next >= 0 && (
            <Link href={`/oyna?id=${group.id}`} className={buttonStyles.primary}>
              <Icon name="play" className="size-4" /> {next === 0 ? "Ezberle" : "Devam et"}
            </Link>
          )}
        </div>
      </div>
      <ol className="mt-4 grid gap-4 md:grid-cols-2">
        {group.cards.map((card, index) => (
          <li
            key={card.id}
            className="flex flex-col gap-3 rounded-xl border border-line bg-surface p-4"
          >
            <p className="flex items-center justify-between gap-3 text-xs font-semibold text-accent">
              {index + 1}. bölüm
              {(card.answers?.at(-1) ?? 0) > 0 && (
                <span className="flex items-center gap-1 text-know">
                  <Icon name="check" className="size-4" /> Ezberlendi
                </span>
              )}
            </p>
            <p className="flex-1 text-lg break-words whitespace-pre-line">{card.front}</p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted">{card.answers && tallyText(tally([card]))}</p>
              <Link
                href={`/oyna?id=${group.id}&bolum=${index + 1}`}
                aria-label={`${index + 1}. bölümü çalış`}
                className={buttonStyles.secondary}
              >
                Çalış
              </Link>
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}

export function ReciteSession({
  group,
  tone,
  start,
}: {
  group: Group;
  tone: number;
  /** Adresteki bölüm: "1", "2"… ya da "hepsi". Yoksa kalınan yer. */
  start: string | null;
}) {
  // Çalışırken başka cihazdan gelen değişiklik adımları kaydırmasın.
  const [cards] = useState(group.cards);
  const [target, setTarget] = useState<Target>(() => {
    if (start === "hepsi") return "whole";
    const index = start === null ? nextPart(cards) : Number(start) - 1;
    return index in cards ? index : start === null ? "whole" : 0;
  });
  const [run, setRun] = useState(0);
  const steps =
    target === "whole" ? [wholeStep(cards, "Baştan sona")] : partSteps(cards, target);
  const [index, setIndex] = useState(0);
  /** Bu çalışmada ezberden yazarken takılınan bölümler. */
  const [missed, setMissed] = useState<string[]>([]);
  const { save, saveError } = useSave();
  const finished = index >= steps.length;

  function go(next: Target) {
    setTarget(next);
    setIndex(0);
    setMissed([]);
    setRun(run + 1);
  }

  function onDone(slips: string[]) {
    const { record } = steps[index];
    if (record.length > 0) {
      save((data) =>
        record.reduce((now, id) => recordAnswer(now, group.id, id, !slips.includes(id)), data),
      );
      setMissed([...missed, ...record.filter((id) => slips.includes(id))]);
    }
    setIndex(index + 1);
  }

  const name = target === "whole" ? "Metnin tamamı" : `${target + 1}. bölüm`;
  return (
    <>
      <GroupBand
        tone={tone}
        title={group.name}
        backHref={`/grup?id=${group.id}`}
        backLabel="Metne dön"
      >
        <p className="shrink-0 text-sm font-semibold tabular-nums">
          {Math.min(index + 1, steps.length)} / {steps.length}
        </p>
      </GroupBand>
      <div data-tone={tone} className="h-1 bg-line">
        <div
          className="h-full bg-accent transition-[width] motion-reduce:transition-none"
          style={{ width: `${(index / steps.length) * 100}%` }}
        />
      </div>
      <main
        data-tone={tone}
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-4 px-5 py-5 sm:py-10"
      >
        {saveError}
        {finished ? (
          <Done
            name={name}
            missed={missed.length > 0}
            next={target !== "whole" && target + 1 < cards.length ? target + 1 : null}
            groupId={group.id}
            onNext={go}
            onAgain={() => go(target)}
            onWhole={target === "whole" ? undefined : () => go("whole")}
          />
        ) : (
          <Typing
            key={run}
            name={name}
            step={steps[index]}
            lang={groupLang(group)}
            onDone={onDone}
            onSkip={() => setIndex(index + 1)}
          />
        )}
      </main>
    </>
  );
}

function Typing({
  name,
  step,
  lang,
  onDone,
  onSkip,
}: {
  name: string;
  step: Step;
  lang: string | null;
  /** Takılınan bölümlerle çağrılır. */
  onDone: (slips: string[]) => void;
  onSkip: () => void;
}) {
  const [typed, setTyped] = useState("");
  const [slips, setSlips] = useState<string[]>([]);
  /** Yanlış yazıldığı ya da istendiği için açılan kelimeler. */
  const [shown, setShown] = useState<number[]>([]);
  const field = useRef<HTMLTextAreaElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const audible = useCanSpeak(lang);
  const { words, fresh } = step;
  const { done, wrong, typo } = checkTyped(words, typed);
  const text = words.map((word) => word.text).join(" ");

  useLayoutEffect(() => field.current?.focus(), []);
  useLayoutEffect(() => {
    // Uzun metinde sıradaki kelime görünür kalsın; sayfa yerinden oynamasın.
    const view = box.current;
    const word = view?.querySelector<HTMLElement>("[data-current]");
    if (view && word) view.scrollTop = word.offsetTop - view.clientHeight / 2;
  }, [done, step]);

  function clear() {
    setTyped("");
    setSlips([]);
    setShown([]);
  }

  function open(index: number): string[] {
    if (!shown.includes(index)) setShown([...shown, index]);
    const next = [...slips, words[index].cardId];
    setSlips(next);
    return next;
  }

  function onType(value: string) {
    const result = checkTyped(words, value);
    if (result.done === words.length) {
      // Alan yerinde kalır, telefonda klavye kapanmaz.
      clear();
      onDone(slips);
      return;
    }
    // Biten adımın sonundaki nokta ya da boşluk bu adıma taşmasın.
    setTyped(value.replace(/^[^\p{L}\p{N}]+/u, ""));
    if (result.wrong) open(result.done);
  }

  return (
    <>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{step.title}</h1>
        <p className="mt-1 text-sm text-muted">
          {name} ·{" "}
          {fresh >= 0 ? "Baştan yaz, yazarken sesli oku." : "Ezberden yaz, yazarken sesli oku."}
        </p>
      </div>
      <div
        ref={box}
        className="relative max-h-[28dvh] min-h-24 overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-xl leading-9 sm:max-h-[42dvh] sm:text-2xl sm:leading-11"
      >
        {words.map((word, i) => {
          const previous = words[i - 1];
          const newPart = previous && previous.cardId !== word.cardId;
          const newLine = previous && (newPart || previous.line !== word.line);
          const open = i < done || i === fresh || shown.includes(i);
          const color =
            i < done ? "text-ink" : i === fresh ? "font-semibold text-accent" : "text-miss";
          return (
            <span key={i}>
              {newLine ? <br /> : " "}
              {newPart && <br />}
              <span
                data-current={i === done || undefined}
                className={`rounded px-0.5 ${
                  open ? color : "bg-soft text-transparent select-none"
                } ${i === done ? "outline-2 outline-accent/50" : ""}`}
              >
                {open ? word.text : <span aria-hidden>{word.text}</span>}
              </span>
            </span>
          );
        })}
      </div>
      <textarea
        ref={field}
        rows={2}
        value={typed}
        onChange={(event) => onType(event.target.value)}
        aria-label={`${step.title}: metni yaz`}
        aria-invalid={wrong || typo}
        placeholder="Buraya yaz"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="off"
        spellCheck={false}
        className={`${fieldStyles} text-lg! ${wrong || typo ? "border-miss!" : ""}`}
      />
      <p role="status" className="min-h-5 text-sm text-miss">
        {wrong && `Burada “${words[done].text}” olmalı. Son kelimeyi silip düzelt.`}
      </p>
      <div className="flex flex-wrap gap-2">
        {/* Ezberden yazarken okumak cevabı söylerdi. */}
        {fresh >= 0
          ? lang &&
            audible && (
              <button
                type="button"
                className={buttonStyles.secondary}
                onClick={() => {
                  speak([text], lang);
                  field.current?.focus();
                }}
              >
                <SpeakIcon texts={[text]} className="size-4.5" /> Dinle
              </button>
            )
          : null}
        {done !== fresh && (
          <button
            type="button"
            className={buttonStyles.secondary}
            onClick={() => {
              open(done);
              field.current?.focus();
            }}
          >
            Kelimeyi göster
          </button>
        )}
        <button
          type="button"
          className={`${buttonStyles.secondary} ml-auto`}
          onClick={() => {
            clear();
            onSkip();
            field.current?.focus();
          }}
        >
          Bu adımı geç
        </button>
      </div>
      <SpeechError />
    </>
  );
}

function Done({
  name,
  missed,
  next,
  groupId,
  onNext,
  onAgain,
  onWhole,
}: {
  name: string;
  missed: boolean;
  next: number | null;
  groupId: string;
  onNext: (part: number) => void;
  onAgain: () => void;
  onWhole?: () => void;
}) {
  return (
    <div className="flex flex-col gap-6">
      <div role="status">
        <h1 className="text-4xl tracking-tight">{name} bitti</h1>
        <p className="mt-2 text-muted">
          {missed
            ? "Ezberden yazarken takıldığın yer oldu. Bir kez daha yazmak iyi gelir."
            : "Ezberden yazarken hiç takılmadın."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {next !== null && (
          <button className={buttonStyles.primary} onClick={() => onNext(next)} autoFocus>
            Sıradaki bölüm
          </button>
        )}
        {next === null && onWhole && (
          <button className={buttonStyles.primary} onClick={onWhole} autoFocus>
            Baştan sona yaz
          </button>
        )}
        <button className={buttonStyles.secondary} onClick={onAgain}>
          Bir daha yaz
        </button>
        <Link href={`/grup?id=${groupId}`} className={buttonStyles.secondary}>
          Metne dön
        </Link>
      </div>
    </div>
  );
}
