"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from "react";
import { groupLang, recordAnswer, type Group } from "@/lib/cards";
import {
  checkTyped,
  nextPart,
  partSteps,
  proseSteps,
  reviewSteps,
  spokenLines,
  wholeStep,
  type Step,
} from "@/lib/recite";
import { dayLabel, dueCards, nextReview } from "@/lib/review";
import { speak, speakTyped, stopSpeech } from "@/lib/speech";
import { tally } from "@/lib/stats";
import { GroupBand } from "./group-band";
import { Icon } from "./icons";
import { TextReviews } from "./reviews";
import { AutoSpeechToggle, SpeakIcon, SpeechError, useAutoSpeech, useCanSpeak } from "./speech";
import { tallyText } from "./stats-view";
import { buttonStyles, fieldStyles, Key, useSave } from "./ui";

/** Bölüm sırası, metnin tamamı ya da tekrar günü gelen bölümler. */
type Target = number | "whole" | "due";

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
            {group.prose ? "Baştan sona söyle" : "Baştan sona yaz"}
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
      <TextReviews group={group} />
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
  /** Adresteki bölüm: "1", "2"…, "hepsi" ya da "tekrar". Yoksa kalınan yer. */
  start: string | null;
}) {
  // Çalışırken başka cihazdan gelen değişiklik adımları kaydırmasın.
  const [cards] = useState(group.cards);
  const [due] = useState(() => dueCards(cards, new Date()));
  const [target, setTarget] = useState<Target>(() => {
    if (start === "tekrar" && due.length > 0) return "due";
    if (start === "hepsi" || start === "tekrar") return "whole";
    const index = start === null ? nextPart(cards) : Number(start) - 1;
    return index in cards ? index : start === null ? "whole" : 0;
  });
  const [run, setRun] = useState(0);
  const { prose } = group;
  const steps =
    target === "due"
      ? reviewSteps(cards, due, prose)
      : target === "whole"
        ? prose
          ? reviewSteps(cards, cards, prose)
          : [wholeStep(cards, "Baştan sona")]
        : prose
          ? proseSteps(cards[target])
          : partSteps(cards, target);
  const [index, setIndex] = useState(0);
  /** Bu çalışmada ezberden yazarken takılınan bölümler. */
  const [missed, setMissed] = useState<string[]>([]);
  const { save, saveError } = useSave();
  const finished = index >= steps.length;
  const lang = groupLang(group);

  // Sayfadan çıkınca okuma sürmesin.
  useEffect(() => stopSpeech, []);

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

  const name =
    target === "whole" ? "Metnin tamamı" : target === "due" ? "Tekrar" : `${target + 1}. bölüm`;
  const next = typeof target === "number" && target + 1 < cards.length ? target + 1 : null;
  const studied = typeof target === "number" ? [cards[target]] : target === "due" ? due : cards;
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
            review={nextReview(
              group.cards.filter((card) => studied.some(({ id }) => id === card.id)),
            )}
            next={next}
            groupId={group.id}
            onNext={go}
            onAgain={() => go(target)}
            onWhole={typeof target === "number" ? () => go("whole") : undefined}
            wholeLabel={prose ? "Baştan sona söyle" : "Baştan sona yaz"}
          />
        ) : steps[index].kind === "read" || steps[index].kind === "recall" ? (
          <Reading
            key={`${run}:${index}`}
            name={name}
            step={steps[index]}
            lang={lang}
            onDone={onDone}
            onSkip={() => setIndex(index + 1)}
          />
        ) : (
          <Typing
            key={run}
            name={name}
            step={steps[index]}
            lang={lang}
            onDone={onDone}
            onSkip={() => setIndex(index + 1)}
          />
        )}
      </main>
    </>
  );
}

/** Klavye kısayolları: "ArrowRight", "Ctrl+Enter"… false dönen kısayol tuşu tarayıcıya bırakır. */
function useShortcuts(shortcuts: Record<string, (() => boolean | void) | undefined>) {
  const run = useEffectEvent((event: KeyboardEvent) => {
    if (event.repeat || event.isComposing) return;
    if (event.altKey || event.shiftKey || event.metaKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const shortcut = shortcuts[event.ctrlKey ? `Ctrl+${key}` : key];
    if (!shortcut) return;
    // Odaktaki düğme ya da bağlantı bu tuşları zaten kendisi işler.
    const own = key === " " || key === "Enter";
    if (own && !event.ctrlKey && (event.target as Element).closest?.("button, a")) return;
    if (shortcut() !== false) event.preventDefault();
  });
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => run(event);
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);
}

/** Yazının sonuna alışkanlıkla basılan boşluk ya da Enter, yeni gelen ekranı geçmesin. */
function useKeyGuard() {
  useEffect(() => {
    function block(event: KeyboardEvent) {
      if (event.ctrlKey || (event.key !== " " && event.key !== "Enter")) return;
      event.preventDefault();
      event.stopPropagation();
    }
    const stop = () => window.removeEventListener("keydown", block, true);
    window.addEventListener("keydown", block, true);
    const timer = setTimeout(stop, 600);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, []);
}

const boxStyles =
  "relative max-h-[28dvh] min-h-24 overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-xl leading-9 sm:max-h-[42dvh] sm:text-2xl sm:leading-11";

/** Adımın metni. `styleOf` açık kelimenin rengini verir, kapalı kelimede null döner. */
function Words({
  step: { words, cue },
  current = -1,
  styleOf,
}: {
  step: Step;
  current?: number;
  styleOf: (index: number) => string | null;
}) {
  return (
    <>
      {cue && <span className="block text-base text-muted">… {cue}</span>}
      {words.map((word, i) => {
        const previous = words[i - 1];
        const newPart = previous && previous.cardId !== word.cardId;
        const newLine = previous && (newPart || previous.line !== word.line);
        const color = styleOf(i);
        return (
          <span key={i}>
            {newLine ? <br /> : " "}
            {newPart && <br />}
            <span
              data-current={i === current || undefined}
              className={`rounded px-0.5 ${color ?? "bg-soft text-transparent select-none"} ${
                i === current ? "outline-2 outline-accent/50" : ""
              }`}
            >
              {color ? word.text : <span aria-hidden>{word.text}</span>}
            </span>
          </span>
        );
      })}
    </>
  );
}

function StepTitle({
  title,
  children,
  audible,
}: {
  title: string;
  children: string;
  audible: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-muted">{children}</p>
      </div>
      {audible && <AutoSpeechToggle />}
    </div>
  );
}

/** Klavyesiz adımlar: sesli okuma ve bakmadan söyleme. Kısayollar kartlardakiyle aynı. */
function Reading({
  name,
  step,
  lang,
  onDone,
  onSkip,
}: {
  name: string;
  step: Step;
  lang: string | null;
  onDone: (slips: string[]) => void;
  onSkip: () => void;
}) {
  const recall = step.kind === "recall";
  const [open, setOpen] = useState(!recall);
  const audible = useCanSpeak(lang);
  const spoken = spokenLines(step);
  const listen = open && lang && audible ? () => speak(spoken, lang) : undefined;
  const show = () => setOpen(true);
  const finish = (known: boolean) => {
    stopSpeech();
    onDone(known ? [] : step.record);
  };
  const forward = !open ? show : recall ? undefined : () => finish(true);

  useKeyGuard();
  useShortcuts({
    " ": forward,
    Enter: forward,
    d: listen,
    ArrowLeft: open && recall ? () => finish(false) : undefined,
    ArrowRight: open && recall ? () => finish(true) : undefined,
    "Ctrl+Enter": onSkip,
  });

  const big = "min-h-14! text-base!";
  return (
    <>
      <StepTitle title={step.title} audible={false}>
        {`${name} · ${
          recall
            ? open
              ? "Söylediğinle karşılaştır."
              : "Metne bakmadan sesli söyle, sonra açıp karşılaştır."
            : "Anlayarak, yüksek sesle oku."
        }`}
      </StepTitle>
      <div className={`${boxStyles} max-h-[50dvh]! sm:max-h-[55dvh]!`}>
        <Words step={step} styleOf={() => (open ? "text-ink" : null)} />
      </div>
      {!open ? (
        <button type="button" className={`${buttonStyles.primary} ${big}`} onClick={show}>
          Metni göster <Key>Boşluk</Key>
        </button>
      ) : recall ? (
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            className={`${buttonStyles.secondary} ${big} text-miss!`}
            onClick={() => finish(false)}
          >
            <Key>←</Key> Takıldım
          </button>
          <button
            type="button"
            className={`${buttonStyles.secondary} ${big} text-know!`}
            onClick={() => finish(true)}
          >
            Söyledim <Key>→</Key>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={`${buttonStyles.primary} ${big}`}
          onClick={() => finish(true)}
        >
          Okudum <Key>Boşluk</Key>
        </button>
      )}
      <div className="flex flex-wrap gap-2">
        {listen && (
          <button type="button" className={buttonStyles.secondary} onClick={listen}>
            <SpeakIcon texts={spoken} className="size-4.5" /> Dinle <Key>D</Key>
          </button>
        )}
        {recall && (
          <button type="button" className={`${buttonStyles.secondary} ml-auto`} onClick={onSkip}>
            Bu adımı geç <Key>Ctrl ↵</Key>
          </button>
        )}
      </div>
      <SpeechError />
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
  const auto = useAutoSpeech();
  const { words, fresh } = step;
  const copy = step.kind === "copy";
  const { done, wrong, typo } = checkTyped(words, typed);
  const spoken = spokenLines(step);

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
    const ended = result.done === words.length;
    if (auto && lang && audible && result.done > done) {
      if (ended && step.recap) speak(spoken, lang);
      else for (const word of words.slice(done, result.done)) speakTyped(word.text, lang);
    }
    if (ended) {
      // Alan yerinde kalır, telefonda klavye kapanmaz.
      clear();
      onDone(slips);
      return;
    }
    // Biten adımın sonundaki nokta ya da boşluk bu adıma taşmasın.
    setTyped(value.replace(/^[^\p{L}\p{N}]+/u, ""));
    if (result.wrong) open(result.done);
  }

  // Ezberden yazarken okumak cevabı söylerdi.
  const canListen = (fresh >= 0 || copy) && lang !== null && audible;
  function listen() {
    if (lang) speak(spoken, lang);
    field.current?.focus();
  }
  const canReveal = !copy && done !== fresh;
  function reveal() {
    open(done);
    field.current?.focus();
  }
  /** İmleç geride, yazı düzeltiliyorsa ok tuşu kendi işini yapar. */
  function revealByKey() {
    const area = field.current;
    if (area && area.selectionEnd < area.value.length) return false;
    reveal();
  }
  function skip() {
    clear();
    onSkip();
    field.current?.focus();
  }

  useShortcuts({
    ArrowDown: canListen ? listen : undefined,
    ArrowRight: canReveal ? revealByKey : undefined,
    "Ctrl+Enter": skip,
  });

  return (
    <>
      <StepTitle title={step.title} audible={lang !== null && audible}>
        {`${name} · ${
          copy
            ? "Metne bakarak yaz, yazarken sesli oku."
            : fresh >= 0
              ? "Baştan yaz, yazarken sesli oku."
              : "Ezberden yaz, yazarken sesli oku."
        }`}
      </StepTitle>
      <div ref={box} className={boxStyles}>
        <Words
          step={step}
          current={done}
          styleOf={(i) => {
            if (i < done) return "text-ink";
            if (i === fresh) return "font-semibold text-accent";
            if (copy) return "text-muted";
            return shown.includes(i) ? "text-miss" : null;
          }}
        />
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
        {canListen && (
          <button type="button" className={buttonStyles.secondary} onClick={listen}>
            <SpeakIcon texts={spoken} className="size-4.5" /> Dinle <Key>↓</Key>
          </button>
        )}
        {canReveal && (
          <button type="button" className={buttonStyles.secondary} onClick={reveal}>
            Kelimeyi göster <Key>→</Key>
          </button>
        )}
        <button type="button" className={`${buttonStyles.secondary} ml-auto`} onClick={skip}>
          Bu adımı geç <Key>Ctrl ↵</Key>
        </button>
      </div>
      <SpeechError />
    </>
  );
}

function Done({
  name,
  missed,
  review,
  next,
  groupId,
  onNext,
  onAgain,
  onWhole,
  wholeLabel,
}: {
  name: string;
  missed: boolean;
  /** Çalışılan bölümlerin en yakın tekrar günü. */
  review: Date | null;
  next: number | null;
  groupId: string;
  onNext: (part: number) => void;
  onAgain: () => void;
  onWhole?: () => void;
  wholeLabel: string;
}) {
  const [now] = useState(() => new Date());
  const actions = useRef<HTMLDivElement>(null);
  // Enter ile devam edilsin.
  useLayoutEffect(() => actions.current?.querySelector<HTMLElement>("button, a")?.focus(), []);
  useKeyGuard();

  const back = (
    <Link
      href={`/grup?id=${groupId}`}
      className={next === null && !onWhole ? buttonStyles.primary : buttonStyles.secondary}
    >
      Metne dön
    </Link>
  );
  return (
    <div className="flex flex-col gap-6">
      <div role="status">
        <h1 className="text-4xl tracking-tight">{name} bitti</h1>
        <p className="mt-2 text-muted">
          {missed
            ? "Takıldığın yer oldu. Bir kez daha denemek iyi gelir."
            : "Hiç takılmadın."}
          {review && ` Sıradaki tekrar ${dayLabel(review, now)}.`}
        </p>
      </div>
      <div ref={actions} className="flex flex-wrap gap-2">
        {next !== null ? (
          <button type="button" className={buttonStyles.primary} onClick={() => onNext(next)}>
            Sıradaki bölüm <Key>↵</Key>
          </button>
        ) : onWhole ? (
          <button type="button" className={buttonStyles.primary} onClick={onWhole}>
            {wholeLabel} <Key>↵</Key>
          </button>
        ) : (
          back
        )}
        <button type="button" className={buttonStyles.secondary} onClick={onAgain}>
          Bir daha çalış
        </button>
        {(next !== null || onWhole) && back}
      </div>
    </div>
  );
}
