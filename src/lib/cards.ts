export type Card = {
  id: string;
  front: string;
  back: string;
  /**
   * Oynarken verilen cevaplar, eskiden yeniye. Yer kaplamasın diye tek sayı:
   * cevabın saniye olarak zamanı, "Bilemedim" ise eksi.
   */
  answers?: number[];
  /** Yazının son değiştiği an (ms). Eşitlerken hangi cihazın yeni olduğunu söyler. */
  edited?: number;
};
export type Group = {
  id: string;
  name: string;
  /** Ön yüzlerin okunacağı dil ("fr-FR"). "" kapalı, yoksa hiç seçilmemiş. */
  lang?: string;
  /** Metin gruplarında: düz metin. Yoksa şiir gibi, satır satır ezberlenir. */
  prose?: boolean;
  edited?: number;
  cards: Card[];
};
export type Data = {
  version: 1;
  groups: Group[];
  /** Silinen grup ve kartlar: kimlik → silinme anı (ms). Başka cihazdan geri gelmesinler. */
  deleted?: Record<string, number>;
};

export function newId(): string {
  // crypto.randomUUID yalnızca https ve localhost'ta var; bu her yerde çalışır.
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const isTime = (value: unknown) => Number.isSafeInteger(value) && (value as number) > 0;

function parseCard(value: unknown): Card | null {
  if (!isRecord(value)) return null;
  const { id, front, back, answers, edited } = value;
  if (typeof id !== "string" || !id) return null;
  if (typeof front !== "string" || typeof back !== "string") return null;
  if (edited !== undefined && !isTime(edited)) return null;
  if (answers !== undefined) {
    if (!Array.isArray(answers)) return null;
    if (!answers.every((answer) => Number.isSafeInteger(answer) && answer !== 0)) return null;
  }
  return {
    id,
    front,
    back,
    ...(answers !== undefined && { answers }),
    ...(edited !== undefined && { edited: edited as number }),
  };
}

function parseGroup(value: unknown): Group | null {
  if (!isRecord(value)) return null;
  const { id, name, lang, prose, edited, cards } = value;
  if (typeof id !== "string" || !id) return null;
  if (typeof name !== "string" || !Array.isArray(cards)) return null;
  if (lang !== undefined && typeof lang !== "string") return null;
  if (prose !== undefined && typeof prose !== "boolean") return null;
  if (edited !== undefined && !isTime(edited)) return null;
  const parsed = cards.map(parseCard);
  if (parsed.some((card) => card === null)) return null;
  return {
    id,
    name,
    ...(lang !== undefined && { lang }),
    ...(prose !== undefined && { prose }),
    ...(edited !== undefined && { edited: edited as number }),
    cards: parsed as Card[],
  };
}

/** Geçerli bir kayıt ya da yedek değilse null döner. */
export function parseData(raw: string): Data | null {
  try {
    return readData(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function readData(value: unknown): Data | null {
  if (!isRecord(value) || value.version !== 1 || !Array.isArray(value.groups)) {
    return null;
  }
  const groups = value.groups.map(parseGroup);
  if (groups.some((group) => group === null)) return null;
  const { deleted } = value;
  if (deleted === undefined) return { version: 1, groups: groups as Group[] };
  if (!isRecord(deleted) || !Object.values(deleted).every(isTime)) return null;
  return {
    version: 1,
    groups: groups as Group[],
    deleted: deleted as Record<string, number>,
  };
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
  changes: Pick<Group, "name" | "lang" | "prose">,
  now: number = Date.now(),
): Data {
  return changeGroup(data, groupId, (group) => ({ ...group, ...changes, edited: now }));
}

/** Seslendirme dili. Dil özelliğinden önce kaydedilmiş örnek gruplar da Fransızcadır. */
export function groupLang(group: Group): string | null {
  return (group.lang ?? (group.id.startsWith("ornek-") ? "fr-FR" : "")) || null;
}

export function deleteGroup(data: Data, groupId: string, now: number = Date.now()): Data {
  return {
    ...data,
    groups: data.groups.filter((g) => g.id !== groupId),
    deleted: { ...data.deleted, [groupId]: now },
  };
}

export function addCard(
  data: Data,
  groupId: string,
  card: Card,
  now: number = Date.now(),
): Data {
  return changeGroup(data, groupId, (group) => ({
    ...group,
    cards: [...group.cards, { ...card, edited: now }],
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
  now: number = Date.now(),
): Data {
  return changeCard(data, groupId, id, (card) => ({ ...card, front, back, edited: now }));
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

export function deleteCard(
  data: Data,
  groupId: string,
  cardId: string,
  now: number = Date.now(),
): Data {
  const next = changeGroup(data, groupId, (group) => ({
    ...group,
    cards: group.cards.filter((c) => c.id !== cardId),
  }));
  return { ...next, deleted: { ...data.deleted, [cardId]: now } };
}

export function mergeAnswers(card: Card, other: Card | undefined): Card {
  const existing = new Set(card.answers);
  const added = (other?.answers ?? []).filter((answer) => !existing.has(answer));
  if (added.length === 0) return card;
  const answers = [...(card.answers ?? []), ...added];
  return { ...card, answers: answers.sort((a, b) => Math.abs(a) - Math.abs(b) || a - b) };
}

/** Daha önce silinmiş bir şey yedekten dönüyorsa, silme kaydından yeni sayılmalıdır. */
function revive<T extends { id: string; edited?: number }>(
  item: T,
  deleted: Record<string, number> = {},
  now: number,
): T {
  const time = deleted[item.id];
  return time === undefined ? item : { ...item, edited: Math.max(now, time + 1) };
}

/** Yedekte olup burada olmayan grup, kart ve cevapları ekler. Kartların yazısını değiştirmez. */
export function mergeData(current: Data, incoming: Data, now: number = Date.now()): Data {
  const existingIds = new Set(current.groups.map((g) => g.id));
  const incomingById = new Map(incoming.groups.map((g) => [g.id, g]));
  const back = <T extends Card | Group>(item: T) => revive(item, current.deleted, now);
  return {
    ...current,
    groups: [
      ...current.groups.map((group) => {
        const other = incomingById.get(group.id);
        if (!other) return group;
        const cardIds = new Set(group.cards.map((c) => c.id));
        const otherById = new Map(other.cards.map((c) => [c.id, c]));
        const added = other.cards.filter((c) => !cardIds.has(c.id)).map(back);
        const kept = group.cards.map((c) => mergeAnswers(c, otherById.get(c.id)));
        return { ...group, cards: [...kept, ...added] };
      }),
      ...incoming.groups
        .filter((g) => !existingIds.has(g.id))
        .map((g) => back({ ...g, cards: g.cards.map(back) })),
    ],
  };
}

/** Her şeyin yerine yedeği koyar. Yedekte olmayanlar silinmiş, olanlar yeni sayılır. */
export function replaceData(current: Data, incoming: Data, now: number = Date.now()): Data {
  const ids = (data: Data) => data.groups.flatMap((g) => [g.id, ...g.cards.map((c) => c.id)]);
  const kept = new Set(ids(incoming));
  const deleted = { ...current.deleted };
  for (const id of ids(current)) if (!kept.has(id)) deleted[id] = now;
  const renew = <T extends Card | Group>(item: T) => ({
    ...item,
    edited: Math.max(now, (deleted[item.id] ?? 0) + 1),
  });
  return {
    version: 1,
    groups: incoming.groups.map((g) => renew({ ...g, cards: g.cards.map(renew) })),
    ...(Object.keys(deleted).length > 0 && { deleted }),
  };
}
