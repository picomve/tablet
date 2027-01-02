import { readData, type Data } from "./cards";
import { readState, subscribeStore, update } from "./store";
import { createKey, isKey } from "./sync-key";
import { sameData, syncData } from "./sync-merge";

const STORAGE_KEY = "tablet:sync";
/** Arka arkaya gelen cevaplar tek seferde gönderilsin. */
const DELAY = 4000;

export type SyncState = {
  /** null ise bu cihazda eşitleme kapalı. */
  key: string | null;
  status: "idle" | "syncing" | "done" | "offline" | "error";
  /** Son başarılı eşitleme (ms). */
  at: number | null;
};

const OFF: SyncState = { key: null, status: "idle", at: null };
const listeners = new Set<() => void>();
let state: SyncState = OFF;

function setState(next: Partial<SyncState>) {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
}

export const readSync = () => state;
export const serverSync = () => OFF;
export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

type Remote = { version: number; data: Data };

async function request(key: string, init: RequestInit = {}) {
  const response = await fetch("/api/esitle", {
    ...init,
    headers: { Authorization: `Bearer ${key}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok && response.status !== 404 && response.status !== 409) {
    throw new Error(`sync ${response.status}`);
  }
  return { status: response.status, body: await response.json() };
}

function asRemote(body: { version: number; data: unknown }): Remote {
  const data = readData(body.data);
  if (!data) throw new Error("sync data");
  return { version: body.version, data };
}

async function pull(key: string): Promise<Remote | null> {
  const { status, body } = await request(key);
  return status === 404 ? null : asRemote(body);
}

/** Kendi yazdığımız değişiklik yeni bir eşitleme başlatmasın. */
let applying = false;
function apply(change: (data: Data) => Data): boolean {
  applying = true;
  try {
    return update(change);
  } finally {
    applying = false;
  }
}

async function run(key: string) {
  let remote = await pull(key);
  // Başka bir cihaz araya girerse birleştirip yeniden dener.
  for (let attempt = 0; attempt < 5; attempt++) {
    // Beklerken eşitleme kapatıldıysa hiçbir şeye dokunma.
    if (state.key !== key) return;
    const before = readState();
    if (before.status !== "ready") throw new Error("sync store");
    let local = before.data;
    if (remote) {
      local = syncData(local, remote.data);
      if (!sameData(local, before.data) && !apply(() => local)) throw new Error("sync save");
      if (sameData(local, remote.data)) return;
    }
    const { status, body } = await request(key, {
      method: "PUT",
      body: JSON.stringify({ base: remote?.version ?? 0, data: local }),
    });
    if (status === 200) return;
    remote = status === 409 ? asRemote(body) : null;
  }
  throw new Error("sync busy");
}

let running: Promise<void> | null = null;
let again = false;

export function syncNow(): Promise<void> {
  const { key } = state;
  if (!key) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  setState({ status: "syncing" });
  running = run(key)
    .then(
      () => setState({ status: "done", at: Date.now() }),
      (error) => {
        const offline = !navigator.onLine || error instanceof TypeError;
        setState({ status: offline ? "offline" : "error" });
      },
    )
    .finally(() => {
      running = null;
      if (again) {
        again = false;
        void syncNow();
      }
    });
  return running;
}

function saveKey(key: string): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, key);
  } catch {
    return false;
  }
  setState({ key, status: "idle", at: null });
  return true;
}

/** Yeni bir anahtar üretir ve bu cihazdaki kartları ilk kez gönderir. */
export async function startSync() {
  if (saveKey(createKey())) await syncNow();
}

/** Başka cihazda açılmış eşitlemeye katılır. */
export async function joinSync(key: string): Promise<"ok" | "missing" | "failed"> {
  try {
    if (!(await pull(key))) return "missing";
  } catch {
    return "failed";
  }
  // Bu cihazda eskiden silinenler, öteki cihazda kullanılan kartları silmesin.
  apply(({ version, groups }) => ({ version, groups }));
  if (!saveKey(key)) return "failed";
  await syncNow();
  return "ok";
}

/** Kartlar bu cihazda kalır, yalnızca artık eşitlenmez. */
export function leaveSync() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Depolama kapalıysa anahtar zaten saklanmamıştır.
  }
  setState(OFF);
}

function loadKey() {
  let saved: string | null = null;
  try {
    saved = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    // Depolama kapalıysa eşitleme de kapalıdır.
  }
  const key = isKey(saved) ? saved : null;
  if (key === state.key) return;
  setState({ ...OFF, key });
  void syncNow();
}

/** Uygulama açıkken çalışır: açılışta, geri dönünce ve her değişiklikten sonra eşitler. */
export function watchSync(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    void syncNow();
  };
  const onChange = () => {
    if (applying || !state.key) return;
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY);
  };
  const onReturn = () => {
    // Sekmeden çıkarken bekleyen değişiklik varsa hemen gönder.
    if (document.visibilityState === "hidden") {
      if (timer) flush();
    } else if (Date.now() - (state.at ?? 0) > DELAY) flush();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) loadKey();
  };

  loadKey();
  const unsubscribe = subscribeStore(onChange);
  document.addEventListener("visibilitychange", onReturn);
  window.addEventListener("focus", onReturn);
  window.addEventListener("online", flush);
  window.addEventListener("storage", onStorage);
  return () => {
    clearTimeout(timer);
    unsubscribe();
    document.removeEventListener("visibilitychange", onReturn);
    window.removeEventListener("focus", onReturn);
    window.removeEventListener("online", flush);
    window.removeEventListener("storage", onStorage);
  };
}
