import { describe, expect, it } from "vitest";
import { deleteCard, deleteGroup, readData, recordAnswer, type Data } from "./cards";
import { addShopGroup, bySubject, type ShopGroup, type ShopItem } from "./shop";
import { syncData } from "./sync-merge";

const EMPTY: Data = { version: 1, groups: [] };
const VERBS: ShopGroup = {
  id: "french-verbs-50",
  name: "Fransızca 50 Fiil",
  lang: "fr-FR",
  cards: [
    ["être", "olmak"],
    ["avoir", "sahip olmak"],
  ],
};
const fronts = (data: Data) => data.groups.map((g) => g.cards.map((c) => c.front));

describe("addShopGroup", () => {
  it("grubu sona ekler ve geçerli bir kayıt üretir", () => {
    const own = { id: "x", name: "Benim", cards: [] };
    const data = addShopGroup({ version: 1, groups: [own] }, VERBS, 1000);
    expect(data.groups.map((g) => g.name)).toEqual(["Benim", "Fransızca 50 Fiil"]);
    expect(data.groups[1]).toMatchObject({ id: "french-verbs-50", lang: "fr-FR" });
    expect(readData(JSON.parse(JSON.stringify(data)))).toEqual(data);
  });

  it("aynı kelime iki grupta olsa da kart kimlikleri ayrıdır", () => {
    const data = addShopGroup(addShopGroup(EMPTY, VERBS), { ...VERBS, id: "french-verbs-250" });
    const ids = data.groups.flatMap((g) => g.cards.map((c) => c.id));
    expect(new Set(ids).size).toBe(4);
  });

  it("ikinci kez eklenince cevaplar kalır, kartlar çiftlenmez", () => {
    let data = addShopGroup(EMPTY, VERBS, 1000);
    data = recordAnswer(data, VERBS.id, `${VERBS.id}/être`, true, 2000);
    data = addShopGroup(data, VERBS, 3000);
    expect(fronts(data)).toEqual([["être", "avoir"]]);
    expect(data.groups[0].cards[0].answers).toEqual([2]);
  });

  it("silinen kart ve grup yeniden eklenince eşitlemeden sonra da durur", () => {
    let data = addShopGroup(EMPTY, VERBS, 1000);
    data = deleteCard(data, VERBS.id, `${VERBS.id}/être`, 2000);
    data = deleteGroup(data, VERBS.id, 3000);
    const other = data;
    data = addShopGroup(data, VERBS, 4000);
    expect(fronts(syncData(data, other))).toEqual([["être", "avoir"]]);
    expect(fronts(syncData(other, data))).toEqual([["être", "avoir"]]);
  });

  it("iki cihaz aynı grubu ayrı ayrı eklerse tek grup olur", () => {
    const merged = syncData(addShopGroup(EMPTY, VERBS, 1000), addShopGroup(EMPTY, VERBS, 2000));
    expect(fronts(merged)).toEqual([["être", "avoir"]]);
  });
});

it("bySubject sırayı koruyarak konuya göre ayırır", () => {
  const item = (id: string, subject: string) => ({ id, subject }) as ShopItem;
  const sections = bySubject([item("a", "Fransızca"), item("b", "İsveççe"), item("c", "Fransızca")]);
  expect(sections.map(([subject, items]) => [subject, items.map((i) => i.id)])).toEqual([
    ["Fransızca", ["a", "c"]],
    ["İsveççe", ["b"]],
  ]);
});
