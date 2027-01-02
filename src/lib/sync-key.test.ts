import { expect, it } from "vitest";
import { createKey, isKey, parseKey } from "./sync-key";

it("her seferinde farklı ve geçerli anahtar üretir", () => {
  const keys = Array.from({ length: 200 }, createKey);
  expect(keys.every(isKey)).toBe(true);
  expect(new Set(keys).size).toBe(200);
});

it("kodu da bağlantının tamamını da kabul eder, bozuğu reddeder", () => {
  const key = createKey();
  expect(parseKey(` ${key}\n`)).toBe(key);
  expect(parseKey(`https://ornek.com/esitle#${key}`)).toBe(key);
  expect(parseKey(key.slice(1))).toBeNull();
  expect(parseKey("https://ornek.com/esitle")).toBeNull();
});
