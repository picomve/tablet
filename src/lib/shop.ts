import { mergeData, type Data, type Group } from "./cards";

/** Mağaza listesinde görünen hali; kartlar ancak grup eklenirken iner. */
export type ShopItem = {
  id: string;
  name: string;
  description: string;
  subject: string;
  count: number;
  /** İlk birkaç ön yüz. */
  sample: string[];
};

export type ShopGroup = {
  id: string;
  name: string;
  lang: string;
  cards: [front: string, back: string][];
};

/** Kimlikler sabittir: grubu iki cihaz ayrı ayrı eklese de eşitlenince çiftlenmez. */
function toGroup({ id, name, lang, cards }: ShopGroup, now: number): Group {
  return {
    id,
    name,
    lang,
    edited: now,
    cards: cards.map(([front, back]) => ({ id: `${id}/${front}`, front, back })),
  };
}

/** Grubu kitaplığa ekler. Daha önce silinmişse geri gelir, zaten varsa yalnızca eksik kartlar eklenir. */
export function addShopGroup(data: Data, group: ShopGroup, now: number = Date.now()): Data {
  return mergeData(data, { version: 1, groups: [toGroup(group, now)] }, now);
}

/** Konuya göre, mağazadaki sırayı koruyarak. */
export function bySubject(items: ShopItem[]): [subject: string, items: ShopItem[]][] {
  const subjects = new Map<string, ShopItem[]>();
  for (const item of items) {
    subjects.set(item.subject, [...(subjects.get(item.subject) ?? []), item]);
  }
  return [...subjects];
}

async function load<T>(query = ""): Promise<T> {
  const response = await fetch(`/api/magaza${query}`, { signal: AbortSignal.timeout(15_000) });
  if (!response.ok) throw new Error(`shop ${response.status}`);
  return response.json();
}

export const loadShop = () => load<ShopItem[]>();
export const loadShopGroup = (id: string) =>
  load<ShopGroup>(`?id=${encodeURIComponent(id)}`);
