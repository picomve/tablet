import { isInstalled, isIos } from "./install";
import { reviewDays } from "./review";
import { readState, subscribeStore } from "./store";
import { readSync } from "./sync";

/** Uygulama kapalıyken gelen tekrar bildirimi (Web Push). Günlük görev: api/gunluk. */

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
/** Arka arkaya gelen cevaplar tek seferde, eşitlemeden sonra gönderilsin. */
const DELAY = 6000;

/**
 * none: bu tarayıcıda olmaz ya da henüz bilinmiyor. install: iPhone'da önce ana ekrana
 * eklenmeli. blocked: izin tarayıcıdan kapatılmış.
 */
export type ReminderState = "none" | "install" | "blocked" | "off" | "busy" | "failed" | "on";

const listeners = new Set<() => void>();
let state: ReminderState = "none";
let subscription: PushSubscription | null = null;

function setState(next: ReminderState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export const readReminder = () => state;
export function subscribeReminder(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function keyBytes(key: string) {
  const text = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

async function request(method: "PUT" | "DELETE", body: object) {
  const { key } = readSync();
  const response = await fetch("/api/hatirlatma", {
    method,
    headers: key ? { Authorization: `Bearer ${key}` } : {},
    body: JSON.stringify(body),
    // Uygulama kapatılırken de gitsin.
    keepalive: true,
  });
  if (!response.ok) throw new Error(`reminder ${response.status}`);
}

/** Sunucuya en son giden; aynısı yeniden gönderilmez. */
let sent = "";

/** Günleri yollar. Bildirim kapalıysa yalnızca eşitlenen diğer cihazlar için. */
async function sendDays() {
  const store = readState();
  const { key } = readSync();
  if (store.status !== "ready" || (!subscription && !key)) return;
  const body = { days: reviewDays(store.data), ...(subscription && { subscription }) };
  const text = JSON.stringify([body, key]);
  if (text === sent) return;
  await request("PUT", body);
  sent = text;
}

export async function enableReminder() {
  setState("busy");
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return setState(permission === "denied" ? "blocked" : "off");
    const { pushManager } = await navigator.serviceWorker.ready;
    // Başka anahtarla açılmış eski abonelik yenisini engeller.
    await (await pushManager.getSubscription())?.unsubscribe();
    subscription = await pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: keyBytes(PUBLIC_KEY!),
    });
    await sendDays();
    setState("on");
  } catch {
    await subscription?.unsubscribe().catch(() => false);
    subscription = null;
    setState("failed");
  }
}

export async function disableReminder() {
  const old = subscription;
  subscription = null;
  setState("off");
  if (!old) return;
  await old.unsubscribe().catch(() => false);
  // Ulaşmazsa da olur: iptal edilen adresi sunucu ilk denemede siler.
  await request("DELETE", { endpoint: old.endpoint }).catch(() => {});
}

async function load() {
  // Service worker yalnızca yayındaki sitede kurulur.
  if (!PUBLIC_KEY || process.env.NODE_ENV !== "production") return;
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    if (isIos() && !isInstalled()) setState("install");
    return;
  }
  const { pushManager } = await navigator.serviceWorker.ready;
  subscription = Notification.permission === "granted" ? await pushManager.getSubscription() : null;
  setState(subscription ? "on" : Notification.permission === "denied" ? "blocked" : "off");
}

/** Uygulama açıkken çalışır; günler değişince sunucuya bildirir. */
export function watchReminder(): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    // Eşitleme bitmeden eski günler gitmesin.
    if (readSync().status === "syncing" && document.visibilityState === "visible") return later();
    // Gitmezse bir sonraki değişiklikte ya da açılışta yeniden denenir.
    sendDays().catch(() => {});
  };
  const later = () => {
    clearTimeout(timer);
    timer = setTimeout(flush, DELAY);
  };
  const onVisibility = () => {
    if (document.visibilityState === "visible") later();
    else if (timer) flush();
  };

  load().then(later, () => {});
  const unsubscribe = subscribeStore(later);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("online", later);
  return () => {
    clearTimeout(timer);
    unsubscribe();
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("online", later);
  };
}
