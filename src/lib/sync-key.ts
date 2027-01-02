import { SITE_URL } from "./site";

/** 128 bit rastgele; hesabın yerini tuttuğu için tahmin edilememeli. */
export function createKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function isKey(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{22}$/.test(value);
}

/** Hem kodun kendisini hem de bağlantının tamamını kabul eder. */
export function parseKey(text: string): string | null {
  const key = text.trim().split("#").pop();
  return isKey(key) ? key : null;
}

/** Anahtar # işaretinden sonra durur; tarayıcı orayı sunucuya göndermez. */
export function keyLink(key: string): string {
  const { hostname, origin } = window.location;
  // localhost başka cihazdan açılamaz.
  const base = hostname === "localhost" || hostname === "127.0.0.1" ? SITE_URL : origin;
  return `${base}/esitle#${key}`;
}
