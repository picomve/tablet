import { describe, expect, it } from "vitest";
import {
  addCard,
  addGroup,
  countCards,
  deleteCard,
  deleteGroup,
  groupLang,
  mergeData,
  newId,
  parseData,
  recordAnswer,
  replaceData,
  updateCard,
  updateGroup,
  type Data,
} from "./cards";
import { sampleData } from "./sample";

const data: Data = {
  version: 1,
  groups: [
    { id: "a", name: "A", cards: [{ id: "1", front: "un", back: "bir" }] },
    { id: "b", name: "B", cards: [] },
  ],
};

describe("grup ve kart işlemleri", () => {
  it("yalnızca hedef grubu değiştirir, girdiyi değiştirmez", () => {
    const before = structuredClone(data);
    const next = addCard(data, "a", { id: "2", front: "deux", back: "iki" });
    expect(next.groups[0].cards.map((c) => c.front)).toEqual(["un", "deux"]);
    expect(next.groups[1]).toBe(data.groups[1]);
    expect(data).toEqual(before);
  });

  it("kartı düzenler ve siler", () => {
    const edited = updateCard(data, "a", { id: "1", front: "une", back: "bir" });
    expect(edited.groups[0].cards[0].front).toBe("une");
    expect(deleteCard(data, "a", "1").groups[0].cards).toEqual([]);
  });

  it("grup ekler, adlandırır ve siler", () => {
    expect(addGroup(data, { id: "c", name: "C", cards: [] }).groups).toHaveLength(3);
    expect(updateGroup(data, "b", { name: "Yeni", lang: "fr-FR" }, 5).groups[1]).toEqual({
      id: "b",
      name: "Yeni",
      lang: "fr-FR",
      edited: 5,
      cards: [],
    });
    expect(deleteGroup(data, "a").groups.map((g) => g.id)).toEqual(["b"]);
  });

  it("farklı kimlikler üretir", () => {
    expect(new Set(Array.from({ length: 500 }, newId)).size).toBe(500);
  });
});

describe("parseData", () => {
  it("kaydedilen veriyi aynen geri okur", () => {
    expect(parseData(JSON.stringify(data))).toEqual(data);
  });

  it("grubun dilini korur, dilsiz eski kayıtları da okur", () => {
    const withLang = updateGroup(data, "a", { name: "A", lang: "fr-FR" });
    expect(parseData(JSON.stringify(withLang))).toEqual(withLang);
    expect(groupLang(data.groups[0])).toBeNull();
    expect(groupLang({ id: "ornek-fiiller", name: "F", cards: [] })).toBe("fr-FR");
    expect(groupLang({ id: "ornek-fiiller", name: "F", lang: "", cards: [] })).toBeNull();
  });

  it.each([
    ["bozuk JSON", "{"],
    ["null", "null"],
    ["bilinmeyen sürüm", '{"version":2,"groups":[]}'],
    ["grupsuz", '{"version":1}'],
    ["eksik kart alanı", '{"version":1,"groups":[{"id":"a","name":"A","cards":[{"id":"1","front":"x"}]}]}'],
  ])("reddeder: %s", (_, raw) => {
    expect(parseData(raw)).toBeNull();
  });
});

describe("cevap geçmişi", () => {
  const answered = recordAnswer(
    recordAnswer(data, "a", "1", true, 100_000),
    "a",
    "1",
    false,
    200_999,
  );

  it("cevabı zamanıyla kaydeder, yedekten aynen geri okur", () => {
    expect(answered.groups[0].cards[0].answers).toEqual([100, -200]);
    expect(parseData(JSON.stringify(answered))).toEqual(answered);
  });

  it("kart düzenlenince geçmiş silinmez", () => {
    const edited = updateCard(answered, "a", { id: "1", front: "une", back: "bir" }, 7);
    expect(edited.groups[0].cards[0]).toEqual({
      id: "1",
      front: "une",
      back: "bir",
      answers: [100, -200],
      edited: 7,
    });
  });

  it("birleştirince iki cihazın cevaplarını sıralı toplar, çiftlemez", () => {
    const other = recordAnswer(
      recordAnswer(data, "a", "1", true, 100_000),
      "a",
      "1",
      true,
      150_000,
    );
    const merged = mergeData(answered, other);
    expect(merged.groups[0].cards[0].answers).toEqual([100, 150, -200]);
    expect(mergeData(merged, other)).toEqual(merged);
  });

  it.each([["[0]"], ['["1"]'], ["[1.5]"], ["{}"]])("bozuk geçmişi reddeder: %s", (answers) => {
    const raw = `{"version":1,"groups":[{"id":"a","name":"A","cards":[{"id":"1","front":"x","back":"y","answers":${answers}}]}]}`;
    expect(parseData(raw)).toBeNull();
  });
});

describe("mergeData", () => {
  it("eksikleri ekler, mevcut kartları ve düzenlemeleri korur", () => {
    const incoming: Data = {
      version: 1,
      groups: [
        {
          id: "a",
          name: "Eski ad",
          cards: [
            { id: "1", front: "eski", back: "eski" },
            { id: "2", front: "deux", back: "iki" },
          ],
        },
        { id: "c", name: "C", cards: [] },
      ],
    };
    const merged = mergeData(data, incoming);
    expect(merged.groups.map((g) => g.name)).toEqual(["A", "B", "C"]);
    expect(merged.groups[0].cards.map((c) => c.front)).toEqual(["un", "deux"]);
  });

  it("aynı yedeği iki kez eklemek bir şeyi çiftlemez", () => {
    expect(mergeData(data, data)).toEqual(data);
  });
});

describe("silme kaydı ve yedek", () => {
  const deleted = deleteCard(deleteGroup(data, "b", 50), "a", "1", 60);

  it("silinenleri zamanıyla kaydeder ve geri okur", () => {
    expect(deleted.deleted).toEqual({ b: 50, "1": 60 });
    expect(parseData(JSON.stringify(deleted))).toEqual(deleted);
    expect(parseData('{"version":1,"groups":[],"deleted":{"a":"x"}}')).toBeNull();
  });

  it("yedekten geri gelen, silme kaydından yeni sayılır", () => {
    const merged = mergeData(deleted, data, 55);
    expect(merged.groups.map((g) => [g.id, g.edited])).toEqual([
      ["a", undefined],
      ["b", 55],
    ]);
    expect(merged.groups[0].cards[0].edited).toBe(61);
  });

  it("hepsini değiştir: yedekte olmayanı silinmiş sayar", () => {
    const incoming: Data = { version: 1, groups: [{ id: "b", name: "B", cards: [] }] };
    expect(replaceData(data, incoming, 90)).toEqual({
      version: 1,
      groups: [{ id: "b", name: "B", cards: [], edited: 90 }],
      deleted: { a: 90, "1": 90 },
    });
  });
});

describe("örnek kartlar", () => {
  it("50 fiil ve 50 kelime, hepsi dolu ve tekrarsız", () => {
    expect(sampleData.groups.map((g) => g.cards.length)).toEqual([50, 50]);
    expect(countCards(sampleData)).toBe(100);
    const cards = sampleData.groups.flatMap((g) => g.cards);
    expect(new Set(cards.map((c) => c.id)).size).toBe(100);
    expect(new Set(cards.map((c) => c.front)).size).toBe(100);
    expect(cards.every((c) => c.front.trim() && c.back.trim())).toBe(true);
  });
});
