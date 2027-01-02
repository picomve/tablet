import { useSyncExternalStore } from "react";
import { parseData, type Data } from "./cards";
import { sampleData } from "./sample";

/**
 * Kartların bu cihazda saklandığı tek yer. Ekranlar yalnızca burayı okur ve
 * yazar; cihazlar arası eşitleme (sync.ts) arka planda buranın üzerine çalışır.
 */
export const STORAGE_KEY = "tablet:data";

export type StoreState =
  | { status: "loading" }
  | { status: "ready"; data: Data }
  /** Kayıt okunamıyor. Kullanıcı karar verene kadar üzerine yazılmaz. */
  | { status: "corrupt"; raw: string }
  /** Tarayıcı localStorage'a izin vermiyor. */
  | { status: "unavailable" };

const LOADING: StoreState = { status: "loading" };
const UNAVAILABLE: StoreState = { status: "unavailable" };
const SAMPLE: StoreState = { status: "ready", data: sampleData };

const listeners = new Set<() => void>();
let cache: { raw: string; state: StoreState } | null = null;

export function readState(): StoreState {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return UNAVAILABLE;
  }
  // Henüz hiç kayıt yok: örnekler gösterilir, ilk değişiklikle birlikte kaydedilir.
  if (raw === null) return SAMPLE;
  if (cache?.raw !== raw) {
    const data = parseData(raw);
    cache = {
      raw,
      state: data ? { status: "ready", data } : { status: "corrupt", raw },
    };
  }
  return cache.state;
}

function write(data: Data): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

/**
 * Değişikliği her zaman o anki kaydın üzerine uygular; başka bir sekmede
 * eklenen kartlar bu yüzden kaybolmaz. Kaydedilemezse false döner.
 */
export function update(change: (data: Data) => Data): boolean {
  const state = readState();
  if (state.status !== "ready") return false;
  return write(change(state.data));
}

/** Bütün kaydı değiştirir. Bozuk kaydın üzerine yazan tek işlem budur. */
export function replaceAll(data: Data): boolean {
  return write(data);
}

export function subscribeStore(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useStore(): StoreState {
  return useSyncExternalStore(subscribeStore, readState, () => LOADING);
}
