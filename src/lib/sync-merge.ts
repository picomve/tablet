import { mergeAnswers, type Card, type Data, type Group } from "./cards";

/**
 * İki cihazın verisini birleştirir. Cevaplar toplanır; yazılarda son düzenleme,
 * düzenlemeyle silme arasında en son yapılan geçerlidir. Eşitlikte sunucununki
 * kalır, böylece bütün cihazlar aynı sonuca varır.
 */
export function syncData(local: Data, remote: Data): Data {
  const deleted = { ...remote.deleted };
  for (const [id, time] of Object.entries(local.deleted ?? {})) {
    deleted[id] = Math.max(time, deleted[id] ?? 0);
  }
  const isDeleted = (id: string, edited: number) => (deleted[id] ?? -1) >= edited;

  const groups = union(local.groups, remote.groups, (mine, theirs) => ({
    ...newer(mine, theirs),
    cards: union(mine.cards, theirs.cards, (a, b) => mergeAnswers(newer(a, b), other(a, b))),
  }))
    .map((group) => {
      const cards = group.cards.filter((card) => !isDeleted(card.id, card.edited ?? 0));
      return cards.length === group.cards.length ? group : { ...group, cards };
    })
    // Başka cihazda silinmiş gruba sonradan kart eklendiyse grup geri gelir.
    .filter((group) => !isDeleted(group.id, lastEdit(group)));

  return {
    version: 1,
    groups,
    ...(Object.keys(deleted).length > 0 && { deleted }),
  };
}

type Item = { id: string; edited?: number };

function newer<T extends Item>(mine: T, theirs: T): T {
  return (mine.edited ?? 0) > (theirs.edited ?? 0) ? mine : theirs;
}

function other(mine: Card, theirs: Card): Card {
  return newer(mine, theirs) === mine ? theirs : mine;
}

function lastEdit(group: Group): number {
  return Math.max(group.edited ?? 0, ...group.cards.map((card) => card.edited ?? 0));
}

/** Sunucunun sırası korunur, yalnızca burada olanlar sona eklenir. */
function union<T extends Item>(mine: T[], theirs: T[], merge: (mine: T, theirs: T) => T): T[] {
  const mineById = new Map(mine.map((item) => [item.id, item]));
  const theirIds = new Set(theirs.map((item) => item.id));
  return [
    ...theirs.map((item) => {
      const match = mineById.get(item.id);
      return match ? merge(match, item) : item;
    }),
    ...mine.filter((item) => !theirIds.has(item.id)),
  ];
}

/** Alanların sırası önemsizdir; veritabanı onları kendi sırasıyla döndürür. */
function canonical(data: Data): string {
  return JSON.stringify(data, (_, value) =>
    typeof value === "object" && value !== null && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1)))
      : value,
  );
}

export function sameData(a: Data, b: Data): boolean {
  return canonical(a) === canonical(b);
}
