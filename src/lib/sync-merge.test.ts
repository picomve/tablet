import { describe, expect, it } from "vitest";
import {
  addCard,
  addGroup,
  deleteCard,
  deleteGroup,
  mergeData,
  recordAnswer,
  replaceData,
  updateCard,
  updateGroup,
  type Data,
} from "./cards";
import { sameData, syncData } from "./sync-merge";

const base: Data = {
  version: 1,
  groups: [
    { id: "g", name: "G", cards: [{ id: "1", front: "un", back: "bir" }] },
    { id: "h", name: "H", cards: [] },
  ],
};
const both = (a: Data, b: Data) => {
  const result = syncData(a, b);
  // Hangi cihaz önce eşitlerse eşitlesin içerik aynı olmalı.
  const sorted = (d: Data) => ({
    ...d,
    groups: d.groups
      .map((g) => ({ ...g, cards: g.cards.toSorted((x, y) => x.id.localeCompare(y.id)) }))
      .toSorted((x, y) => x.id.localeCompare(y.id)),
  });
  expect(sameData(sorted(result), sorted(syncData(b, a)))).toBe(true);
  return result;
};

describe("syncData", () => {
  it("iki cihazın cevaplarını toplar", () => {
    const phone = recordAnswer(base, "g", "1", true, 5_000);
    const pc = recordAnswer(base, "g", "1", false, 3_000);
    expect(both(phone, pc).groups[0].cards[0].answers).toEqual([-3, 5]);
  });

  it("son düzenleme kalır, cevaplar yine birleşir", () => {
    const phone = recordAnswer(
      updateCard(base, "g", { id: "1", front: "eski", back: "x" }, 10),
      "g",
      "1",
      true,
      1_000,
    );
    const pc = updateCard(base, "g", { id: "1", front: "yeni", back: "y" }, 20);
    expect(both(phone, pc).groups[0].cards[0]).toMatchObject({ front: "yeni", answers: [1] });
  });

  it("silinen kart ve grup öteki cihazdan geri gelmez", () => {
    const phone = deleteGroup(deleteCard(base, "g", "1", 10), "h", 10);
    const merged = both(phone, recordAnswer(base, "g", "1", true, 1_000));
    expect(merged.groups.map((g) => [g.id, g.cards.length])).toEqual([["g", 0]]);
  });

  it("silindikten sonra düzenlenen ya da kart eklenen kaybolmaz", () => {
    const phone = deleteGroup(deleteCard(base, "g", "1", 10), "h", 10);
    let pc = updateCard(base, "g", { id: "1", front: "une", back: "bir" }, 20);
    pc = addCard(pc, "h", { id: "2", front: "deux", back: "iki" }, 20);
    const merged = both(phone, pc);
    expect(merged.groups.map((g) => g.cards.map((c) => c.front))).toEqual([["une"], ["deux"]]);
  });

  it("yedekten geri yüklenen, eşitlenince yeniden silinmez", () => {
    const removed = deleteGroup(base, "g", 10);
    expect(syncData(mergeData(removed, base, 20), removed).groups).toHaveLength(2);
    const replaced = replaceData(base, { version: 1, groups: [base.groups[1]] }, 30);
    expect(syncData(replaced, base).groups.map((g) => g.id)).toEqual(["h"]);
  });

  it("alan sırası farklı olan aynı veriyi değişmemiş sayar", () => {
    const shuffled = JSON.parse('{"groups":[],"deleted":{"b":2,"a":1},"version":1}');
    expect(sameData({ version: 1, groups: [], deleted: { a: 1, b: 2 } }, shuffled)).toBe(true);
  });
});

describe("rastgele kullanım", () => {
  it("üç cihaz hep aynı sonuca varır, silinmeyen kartın cevabı kaybolmaz", () => {
    let seed = 42;
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let round = 0; round < 60; round++) {
      let server = base;
      const devices = [base, base, base];
      const given = new Map<string, number[]>();
      const sync = (d: number) => {
        devices[d] = syncData(devices[d], server);
        server = devices[d];
      };
      for (let step = 1; step <= 60; step++) {
        const d = random(3);
        const now = step * 1000;
        const data = devices[d];
        const group = data.groups[random(Math.max(data.groups.length, 1))];
        const card = group?.cards[random(Math.max(group.cards.length, 1))];
        const action = random(10);
        if (action < 3) sync(d);
        else if (action === 3) {
          devices[d] = addGroup(data, { id: `g${step}`, name: "x", cards: [] });
        } else if (!group) continue;
        else if (action === 4) {
          devices[d] = addCard(data, group.id, { id: `c${step}`, front: "f", back: "b" }, now);
        } else if (action === 5) {
          devices[d] = updateGroup(data, group.id, { name: `n${step}` }, now);
        } else if (action === 6 && random(3) === 0) {
          devices[d] = deleteGroup(data, group.id, now);
        } else if (!card) continue;
        else if (action === 7) {
          devices[d] = updateCard(data, group.id, { ...card, front: `f${step}` }, now);
        } else if (action === 8 && random(2) === 0) {
          devices[d] = deleteCard(data, group.id, card.id, now);
        } else {
          devices[d] = recordAnswer(data, group.id, card.id, step % 2 === 0, now);
          given.set(card.id, [...(given.get(card.id) ?? []), step]);
        }
      }
      for (const d of [0, 1, 2, 0, 1]) sync(d);
      expect(sameData(devices[0], devices[1]) && sameData(devices[1], devices[2])).toBe(true);
      // Silinip geri gelen kartın eski cevapları gidebilir; hiç silinmeyenlerinki gidemez.
      for (const card of server.groups.flatMap((g) => g.cards)) {
        const groupId = server.groups.find((g) => g.cards.includes(card))!.id;
        if (server.deleted?.[card.id] || server.deleted?.[groupId]) continue;
        expect((card.answers ?? []).map(Math.abs)).toEqual(given.get(card.id) ?? []);
      }
    }
  });
});
