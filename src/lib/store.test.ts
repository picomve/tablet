import { beforeEach, describe, expect, it, vi } from "vitest";
import { addGroup, deleteGroup } from "./cards";
import { sampleData } from "./sample";
import { readState, replaceAll, STORAGE_KEY, update } from "./store";

let saved: Map<string, string>;
let full = false;

beforeEach(() => {
  saved = new Map();
  full = false;
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => {
        if (full) throw new Error("QuotaExceededError");
        saved.set(key, value);
      },
    },
  });
});

const names = () => {
  const state = readState();
  return state.status === "ready" ? state.data.groups.map((g) => g.name) : state.status;
};
const group = (name: string) => ({ id: name, name, cards: [] });

describe("saklama", () => {
  it("ilk açılışta örnekleri gösterir", () => {
    expect(names()).toEqual(["Fransızca Fiiller", "Fransızca Kelimeler"]);
  });

  it("silinen örnekler geri gelmez", () => {
    for (const { id } of sampleData.groups) update((d) => deleteGroup(d, id));
    expect(names()).toEqual([]);
  });

  it("değişmeyen kayıt için aynı nesneyi döner", () => {
    update((d) => addGroup(d, group("X")));
    expect(readState()).toBe(readState());
  });

  it("başka sekmenin yazdığını ezmez", () => {
    update((d) => addGroup(d, group("Bu sekme")));
    const other = JSON.parse(saved.get(STORAGE_KEY)!);
    other.groups.push(group("Öteki sekme"));
    saved.set(STORAGE_KEY, JSON.stringify(other));
    update((d) => addGroup(d, group("Yine bu")));
    expect(names().slice(2)).toEqual(["Bu sekme", "Öteki sekme", "Yine bu"]);
  });

  it("bozuk kaydın üzerine yalnızca replaceAll yazar", () => {
    saved.set(STORAGE_KEY, "{bozuk");
    expect(readState()).toEqual({ status: "corrupt", raw: "{bozuk" });
    expect(update((d) => d)).toBe(false);
    expect(saved.get(STORAGE_KEY)).toBe("{bozuk");
    expect(replaceAll(sampleData)).toBe(true);
    expect(readState().status).toBe("ready");
  });

  it("yer kalmadığında false döner, eski kayıt durur", () => {
    update((d) => addGroup(d, group("X")));
    full = true;
    expect(update((d) => addGroup(d, group("Y")))).toBe(false);
    expect(names()).toContain("X");
  });

  it("localStorage kapalıysa bunu bildirir", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("SecurityError");
      },
    });
    expect(readState()).toEqual({ status: "unavailable" });
  });
});
