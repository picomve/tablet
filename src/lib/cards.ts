export type Card = {
  id: string;
  front: string;
  back: string;
  /**
   * Oynarken verilen cevaplar, eskiden yeniye. Yer kaplamasın diye tek sayı:
   * cevabın saniye olarak zamanı, "Bilemedim" ise eksi.
   */
  answers?: number[];
};
export type Group = {
  id: string;
  name: string;
  /** Ön yüzlerin okunacağı dil ("fr-FR"). "" kapalı, yoksa hiç seçilmemiş. */
  lang?: string;
  cards: Card[];
};
export type Data = { version: 1; groups: Group[] };

export function newId(): string {
  // crypto.randomUUID yalnızca https ve localhost'ta var; bu her yerde çalışır.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseCard(value: unknown): Card | null {
  if (!isRecord(value)) return null;
  const { id, front, back, answers } = value;
  if (typeof id !== "string" || !id) return null;
  if (typeof front !== "string" || typeof back !== "string") return null;
  if (answers === undefined) return { id, front, back };
  if (!Array.isArray(answers)) return null;
  if (!answers.every((answer) => Number.isSafeInteger(answer) && answer !== 0)) return null;
  return { id, front, back, answers };
}

function parseGroup(value: unknown): Group | null {
  if (!isRecord(value)) return null;
  const { id, name, lang, cards } = value;
  if (typeof id !== "string" || !id) return null;
  if (typeof name !== "string" || !Array.isArray(cards)) return null;
  if (lang !== undefined && typeof lang !== "string") return null;
  const parsed = cards.map(parseCard);
  if (parsed.some((card) => card === null)) return null;
  return { id, name, ...(lang !== undefined && { lang }), cards: parsed as Card[] };
}

/** Geçerli bir kayıt ya da yedek değilse null döner; hiçbir şeyi sessizce atlamaz. */
export function parseData(raw: string): Data | null {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.groups)) {
    return null;
  }
  const groups = value.groups.map(parseGroup);
  if (groups.some((group) => group === null)) return null;
  return { version: 1, groups: groups as Group[] };
}

export function countCards(data: Data): number {
  return data.groups.reduce((total, group) => total + group.cards.length, 0);
}

function changeGroup(
  data: Data,
  groupId: string,
  change: (group: Group) => Group,
): Data {
  return {
    ...data,
    groups: data.groups.map((g) => (g.id === groupId ? change(g) : g)),
  };
}

export function addGroup(data: Data, group: Group): Data {
  return { ...data, groups: [...data.groups, group] };
}

export function updateGroup(
  data: Data,
  groupId: string,
  changes: Pick<Group, "name" | "lang">,
): Data {
  return changeGroup(data, groupId, (group) => ({ ...group, ...changes }));
}

/** Seslendirme dili. Dil özelliğinden önce kaydedilmiş örnek gruplar da Fransızcadır. */
export function groupLang(group: Group): string | null {
  return (group.lang ?? (group.id.startsWith("ornek-") ? "fr-FR" : "")) || null;
}

export function deleteGroup(data: Data, groupId: string): Data {
  return { ...data, groups: data.groups.filter((g) => g.id !== groupId) };
}

export function addCard(data: Data, groupId: string, card: Card): Data {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    cards: [...group.cards, card],
  }));
}

function changeCard(
  data: Data,
  groupId: string,
  cardId: string,
  change: (card: Card) => Card,
): Data {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    cards: group.cards.map((c) => (c.id === cardId ? change(c) : c)),
  }));
}

/** Yazıları değiştirir; cevap geçmişi kalır. */
export function updateCard(
  data: Data,
  groupId: string,
  { id, front, back }: Pick<Card, "id" | "front" | "back">,
): Data {
  return changeCard(data, groupId, id, (card) => ({ ...card, front, back }));
}

export function recordAnswer(
  data: Data,
  groupId: string,
  cardId: string,
  known: boolean,
  time: number = Date.now(),
): Data {
  const seconds = Math.floor(time / 1000);
  return changeCard(data, groupId, cardId, (card) => ({
    ...card,
    answers: [...(card.answers ?? []), known ? seconds : -seconds],
  }));
}

export function deleteCard(data: Data, groupId: string, cardId: string): Data {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    cards: group.cards.filter((c) => c.id !== cardId),
  }));
}

function mergeAnswers(card: Card, other: Card | undefined): Card {
  const existing = new Set(card.answers);
  const added = (other?.answers ?? []).filter((answer) => !existing.has(answer));
  if (added.length === 0) return card;
  const answers = [...(card.answers ?? []), ...added];
  return { ...card, answers: answers.sort((a, b) => Math.abs(a) - Math.abs(b)) };
}

/** Yedekte olup burada olmayan grup, kart ve cevapları ekler. Kartların yazısını değiştirmez. */
export function mergeData(current: Data, incoming: Data): Data {
  const existingIds = new Set(current.groups.map((g) => g.id));
  const incomingById = new Map(incoming.groups.map((g) => [g.id, g]));
  return {
    version: 1,
    groups: [
      ...current.groups.map((group) => {
        const other = incomingById.get(group.id);
        if (!other) return group;
        const cardIds = new Set(group.cards.map((c) => c.id));
        const otherById = new Map(other.cards.map((c) => [c.id, c]));
        const added = other.cards.filter((c) => !cardIds.has(c.id));
        const kept = group.cards.map((c) => mergeAnswers(c, otherById.get(c.id)));
        return { ...group, cards: [...kept, ...added] };
      }),
      ...incoming.groups.filter((g) => !existingIds.has(g.id)),
    ],
  };
}
