import { newId, type Card, type Data, type Group } from "./cards";

/**
 * Metin ezberi. Metnin her bölümü (kıtası) bir karttır: önü bölümün satırları, arkası
 * boş. Böylece cevaplar, eşitleme ve yedek kartlardaki gibi çalışır.
 */
export function isText(group: Group): boolean {
  return group.cards.length > 0 && group.cards.every((card) => card.back === "");
}

/** Bundan uzun satırlar (düz yazı) bölünür; yoksa kelime kelime yazmak bitmez. */
const MAX_WORDS = 12;
/** Bundan uzun kıtalar dörder satıra ayrılır. */
const MAX_LINES = 6;

/** Karşılaştırmada büyük harf, noktalama ve harf işaretleri önemsizdir: "Sönmez," = "sonmez". */
export function keyOf(text: string): string {
  return text
    .toLocaleLowerCase("tr")
    .replaceAll("ı", "i")
    .replaceAll("œ", "oe")
    .replaceAll("æ", "ae")
    .replaceAll("ß", "ss")
    .normalize("NFD")
    .replace(/[^\p{L}\p{N}]/gu, "");
}

/** Tek başına duran noktalama ("—") ayrı kelime sayılmaz, yanındakine eklenir. */
function wordsOf(line: string): string[] {
  const words: string[] = [];
  let before = "";
  for (const token of line.split(/\s+/).filter(Boolean)) {
    if (keyOf(token)) {
      words.push(before + token);
      before = "";
    } else if (words.length > 0) words[words.length - 1] += ` ${token}`;
    else before += `${token} `;
  }
  return words;
}

/** Uzun satırı, olabiliyorsa noktalamadan böler. */
function breakLine(line: string): string[] {
  const lines: string[] = [];
  let words = wordsOf(line);
  while (words.length > MAX_WORDS) {
    const stop = words.slice(0, MAX_WORDS).findLastIndex((word) => /[.,;:!?…]["”’)]*$/.test(word));
    const count = stop >= 3 ? stop + 1 : MAX_WORDS;
    lines.push(words.slice(0, count).join(" "));
    words = words.slice(count);
  }
  if (words.length > 0) lines.push(words.join(" "));
  return lines;
}

/** Yapıştırılan metni bölümlere ayırır; bölümler boş satırla ayrılır. */
export function splitText(text: string): string[] {
  return text
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .flatMap((stanza) => {
      const lines = stanza.split("\n").flatMap(breakLine);
      if (lines.length <= MAX_LINES) return lines.length > 0 ? [lines] : [];
      const parts: string[][] = [];
      for (let i = 0; i < lines.length; i += 4) parts.push(lines.slice(i, i + 4));
      // Tek satırlık bölüm kalmasın.
      if (parts[parts.length - 1].length === 1) parts[parts.length - 2].push(...parts.pop()!);
      return parts;
    })
    .map((lines) => lines.join("\n"));
}

export const joinText = (cards: Card[]) => cards.map((card) => card.front).join("\n\n");

export const textCards = (text: string, now: number = Date.now()): Card[] =>
  splitText(text).map((front) => ({ id: newId(), front, back: "", edited: now }));

/**
 * Metni değiştirir. Bölümler sırasıyla eşleşir, fazlası sona eklenir ya da sondan
 * silinir; eşitleme yeni kartları sona koyduğu için sıra ancak böyle korunur.
 */
export function setText(
  data: Data,
  groupId: string,
  text: string,
  now: number = Date.now(),
): Data {
  const parts = splitText(text);
  const group = data.groups.find(({ id }) => id === groupId);
  if (!group || parts.length === 0) return data;
  const cards = parts.map((front, i): Card => {
    const card = group.cards[i];
    if (!card) return { id: newId(), front, back: "", edited: now };
    return card.front === front ? card : { ...card, front, edited: now };
  });
  const removed = group.cards.slice(parts.length).map(({ id }) => [id, now] as const);
  return {
    ...data,
    groups: data.groups.map((g) => (g === group ? { ...g, cards } : g)),
    ...(removed.length > 0 && { deleted: { ...data.deleted, ...Object.fromEntries(removed) } }),
  };
}

/** İlk ezberlenmemiş bölüm; hepsi ezberlendiyse -1. */
export function nextPart(cards: Card[]): number {
  return cards.findIndex((card) => (card.answers?.at(-1) ?? 0) <= 0);
}

export type Word = { text: string; key: string; cardId: string; line: number };
export type Step = {
  title: string;
  words: Word[];
  /** Yeni gelen, açık duran kelime. Ezberden yazılan adımlarda -1. */
  fresh: number;
  /** Bu adımın sonunda cevabı kaydedilecek bölümler. */
  record: string[];
};

function linesOf(card: Card): Word[][] {
  return card.front.split("\n").map((line, index) =>
    wordsOf(line).map((text) => ({ text, key: keyOf(text), cardId: card.id, line: index })),
  );
}

/** Verilen bölümlerin tamamını bir kez ezberden yazma. */
export function wholeStep(cards: Card[], title: string, record = cards): Step {
  return {
    title,
    words: cards.flatMap((card) => linesOf(card).flat()),
    fresh: -1,
    record: record.map(({ id }) => id),
  };
}

/**
 * Bir bölümün adımları: her satır kelime kelime büyür, bitince 1, 1+2, 1+2+3… diye
 * baştan o satıra kadar ezberden yazılır. Sonda metin baştan buraya kadar bir kez yazılır.
 */
export function partSteps(cards: Card[], part: number): Step[] {
  const lines = linesOf(cards[part]);
  const steps = lines.flatMap((line, i): Step[] => [
    ...line.map((_, w) => ({
      title: `${i + 1}. satır, kelime kelime`,
      words: line.slice(0, w + 1),
      fresh: w,
      record: [],
    })),
    {
      title: `${lines.slice(0, i + 1).map((_, n) => n + 1).join(" + ")}. satır`,
      words: lines.slice(0, i + 1).flat(),
      fresh: -1,
      record: i === lines.length - 1 ? [cards[part].id] : [],
    },
  ]);
  if (part === 0) return steps;
  const before = cards.slice(0, part);
  return [...steps, wholeStep(cards.slice(0, part + 1), "Baştan buraya kadar", before)];
}

/**
 * Yazılanı kelimelerle karşılaştırır. `done` baştan kaç kelimenin tuttuğudur;
 * `wrong` bitmiş (boşluk bırakılmış) kelimenin, `typo` yazılmakta olanın tutmadığını söyler.
 */
export function checkTyped(words: Word[], typed: string) {
  const tokens = typed.split(/\s+/);
  let done = 0;
  for (const [i, token] of tokens.entries()) {
    if (done === words.length) break;
    const key = keyOf(token);
    if (!key) continue;
    if (key === words[done].key) done++;
    else if (i < tokens.length - 1) return { done, wrong: true, typo: false };
    else return { done, wrong: false, typo: !words[done].key.startsWith(key) };
  }
  return { done, wrong: false, typo: false };
}
