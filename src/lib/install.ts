/** Uygulama olarak kurma ve internetsiz çalışma. */

const HIDDEN_KEY = "tablet:install-hidden";

/** Chrome ve Edge'in kurma penceresi; TypeScript'in tarayıcı tiplerinde yok. */
type InstallEvent = Event & { prompt: () => Promise<{ outcome: "accepted" | "dismissed" }> };

/** prompt: düğmeyle kurulur. ios: kullanıcı paylaş menüsünden ekler. */
export type InstallOffer = "none" | "prompt" | "ios";

const listeners = new Set<() => void>();
let installEvent: InstallEvent | null = null;
let hidden = false;

const notify = () => listeners.forEach((listener) => listener());

export function subscribeInstall(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function isInstalled(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    // iOS'un kendi özelliği.
    (navigator as { standalone?: boolean }).standalone === true
  );
}

export function isIos(): boolean {
  const { userAgent, maxTouchPoints } = navigator;
  // iPad kendini Mac olarak tanıtır.
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

function isHidden(): boolean {
  try {
    return hidden || window.localStorage.getItem(HIDDEN_KEY) === "1";
  } catch {
    return hidden;
  }
}

export function readInstall(): InstallOffer {
  if (isInstalled() || isHidden()) return "none";
  if (installEvent) return "prompt";
  return isIos() ? "ios" : "none";
}

export async function install() {
  const event = installEvent;
  // Pencere bir kez açılabilir; vazgeçilirse tarayıcı ileride yenisini gönderir.
  installEvent = null;
  await event?.prompt();
  notify();
}

export function hideInstall() {
  hidden = true;
  try {
    window.localStorage.setItem(HIDDEN_KEY, "1");
  } catch {
    // Kaydedilemezse öneri bir sonraki açılışta yeniden görünür.
  }
  notify();
}

export function watchInstall(): () => void {
  const onOffer = (event: Event) => {
    // Tarayıcının kendi şeridi yerine ana sayfadaki düğme gösterilir.
    event.preventDefault();
    installEvent = event as InstallEvent;
    notify();
  };
  const onInstalled = () => {
    installEvent = null;
    notify();
  };
  window.addEventListener("beforeinstallprompt", onOffer);
  window.addEventListener("appinstalled", onInstalled);

  // Geliştirirken eski dosyaları göstermesin diye yalnızca yayındaki sitede.
  if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).catch(() => {
      // Kurulamazsa site internetle çalışmaya devam eder.
    });
  }
  // Kurulu uygulamanın kartları, cihazda yer azalınca silinmesin.
  if (isInstalled()) void navigator.storage?.persist?.().catch(() => false);

  return () => {
    window.removeEventListener("beforeinstallprompt", onOffer);
    window.removeEventListener("appinstalled", onInstalled);
  };
}
