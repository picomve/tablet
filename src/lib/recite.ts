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

/** Düz metinde bundan uzun paragraflar cümle sonlarından bölünür. */
const MAX_PROSE_WORDS = 60;
const MIN_PROSE_WORDS = 12;

const countWords = (text: string) => text.split(/\s+/).filter(Boolean).length;

function splitParagraph(paragraph: string): string[] {
  // PDF'ten kopyalanan metinde cümlenin ortasına düşen satır sonları birleşir.
  const text = paragraph.trim().replace(/([^\s.!?…:;"”»)])[^\S\n]*\n\s*/g, "$1 ");
  if (!keyOf(text)) return [];
  const sentences = text.match(/[^]+?(?:[.!?…]["”’»)]*\s+|$)/g) ?? [];
  const parts: string[] = [];
  for (const sentence of sentences) {
    const last = parts.at(-1);
    if (last && countWords(last) + countWords(sentence) <= MAX_PROSE_WORDS) {
      parts[parts.length - 1] += sentence;
    } else parts.push(sentence);
  }
  // Sonda birkaç kelimelik bölüm kalmasın.
  if (parts.length > 1 && countWords(parts.at(-1)!) < MIN_PROSE_WORDS) {
    parts[parts.length - 2] += parts.pop()!;
  }
  return parts.map((part) => part.trim());
}

/** Yapıştırılan metni bölümlere ayırır; bölümler boş satırla ayrılır. */
export function splitText(text: string, prose = false): string[] {
  const blocks = text.replace(/\r\n?/g, "\n").split(/\n\s*\n/);
  if (prose) return blocks.flatMap(splitParagraph);
  return blocks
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

export const textCards = (
  text: string,
  prose = false,
  now: number = Date.now(),
): Card[] =>
  splitText(text, prose).map((front) => ({ id: newId(), front, back: "", edited: now }));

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
  const group = data.groups.find(({ id }) => id === groupId);
  const parts = splitText(text, group?.prose);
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
  /**
   * write: ezberden (ya da yalnızca yeni kelimesi açıkken) yazma, copy: bakarak yazma,
   * read: sesli okuma, recall: bakmadan söyleyip metinle karşılaştırma.
   */
  kind: "write" | "copy" | "read" | "recall";
  title: string;
  words: Word[];
  /** Yeni gelen, açık duran kelime. Ezberden yazılan adımlarda -1. */
  fresh: number;
  /** Bu adımın sonunda cevabı kaydedilecek bölümler. */
  record: string[];
  /** Bitince satırın ya da bölümün tamamı okunur. */
  recap: boolean;
  /** Bölüm tek başına gelince nereden başlayacağını hatırlatan önceki satır. */
  cue?: string;
};

function linesOf(card: Card): Word[][] {
  return card.front.split("\n").map((line, index) =>
    wordsOf(line).map((text) => ({ text, key: keyOf(text), cardId: card.id, line: index })),
  );
}

/** Verilen bölümlerin tamamını bir kez ezberden yazma. */
export function wholeStep(cards: Card[], title: string, record = cards): Step {
  return {
    kind: "write",
    title,
    words: cards.flatMap((card) => linesOf(card).flat()),
    fresh: -1,
    record: record.map(({ id }) => id),
    recap: true,
  };
}

const recallStep = (card: Card, title: string): Step => ({
  ...wholeStep([card], title),
  kind: "recall",
  recap: false,
});

/** Verilen bölümler, her biri ayrı adımda ve ezberden. */
export function reviewSteps(cards: Card[], chosen: Card[], prose = false): Step[] {
  return chosen.map((card) => {
    const index = cards.indexOf(card);
    const title = `${index + 1}. bölüm`;
    const before = cards[index - 1]?.front.split("\n").at(-1);
    return {
      ...(prose ? recallStep(card, title) : wholeStep([card], title)),
      ...(before && { cue: breakLine(before).at(-1) }),
    };
  });
}

/** Düz metin kelime kelime büyümez: sesli okunur, bakarak yazılır, sonunda bakmadan söylenir. */
export function proseSteps(card: Card): Step[] {
  const step = wholeStep([card], "", []);
  const read = (title: string): Step => ({ ...step, kind: "read", title, recap: false });
  return [
    read("Sesli oku"),
    { ...step, kind: "copy", title: "Bakarak yaz" },
    read("Bir daha sesli oku"),
    read("Son kez sesli oku"),
    recallStep(card, "Bakmadan söyle"),
  ];
}

/** Sesle okunacak parçalar. Chrome'un internetteki sesi uzun metni yarıda keser. */
export function spokenLines({ words }: Step): string[] {
  const lines: Word[][] = [];
  for (const word of words) {
    const last = lines.at(-1)?.[0];
    if (last && last.cardId === word.cardId && last.line === word.line) lines.at(-1)!.push(word);
    else lines.push([word]);
  }
  return lines.flatMap((line) => breakLine(line.map(({ text }) => text).join(" ")));
}

/**
 * Bir bölümün adımları: her satır kelime kelime büyür, bitince 1, 1+2, 1+2+3… diye
 * baştan o satıra kadar ezberden yazılır. Sonda metin baştan buraya kadar bir kez yazılır.
 */
export function partSteps(cards: Card[], part: number): Step[] {
  const lines = linesOf(cards[part]);
  const steps = lines.flatMap((line, i): Step[] => [
    ...line.map((_, w): Step => ({
      kind: "write",
      title: `${i + 1}. satır, kelime kelime`,
      words: line.slice(0, w + 1),
      fresh: w,
      record: [],
      recap: w === line.length - 1,
    })),
    {
      kind: "write",
      title: `${lines.slice(0, i + 1).map((_, n) => n + 1).join(" + ")}. satır`,
      words: lines.slice(0, i + 1).flat(),
      fresh: -1,
      record: i === lines.length - 1 ? [cards[part].id] : [],
      recap: true,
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
