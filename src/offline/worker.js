/**
 * Service worker: siteyi cihaza indirir ve internet yokken oradan açar.
 * /sw.js adresinden, başına VERSION eklenerek sunulur (src/app/sw.js/route.ts).
 */
const PREFIX = "tablet-site-";
const CACHE = PREFIX + VERSION;
/** Sayfalar statiktir; "?id=…" yalnızca tarayıcıda okunur, HTML hep aynıdır. */
const PAGES = ["/", "/grup", "/oyna", "/istatistik", "/magaza", "/esitle"];
const EXTRAS = ["/manifest.webmanifest", "/icon.svg"];
/** Çok yavaş bağlantıda sayfayı bu kadar bekler, sonra cihazdakini açar. */
const PATIENCE = 4000;

/** Adres tutuyorsa yeter; istek başlıkları farklı diye kopya boşa çıkmasın. */
const ANY = { ignoreVary: true };

const isAsset = (path) => path.startsWith("/_next/static/");

/** Metindeki kod, stil ve yazı tipi adresleri. Stillerde adresler görelidir. */
function assetsIn(text, base) {
  const found = [
    ...text.matchAll(/\/_next\/static\/[^"'\\\s)<>]+/g),
    ...text.matchAll(/(?<=url\(["']?)[^"')]+/g),
  ];
  return found
    .map(([address]) => new URL(address, base))
    .filter((url) => url.origin === location.origin && isAsset(url.pathname))
    .map((url) => url.href);
}

async function download(address) {
  const response = await fetch(address, { cache: "no-cache" });
  if (!response.ok) throw new Error(`${address}: ${response.status}`);
  return response;
}

/** Bir dosya bile inmezse kurulum iptal olur; eldeki eksiksiz sürüm kalır. */
async function install() {
  const cache = await caches.open(CACHE);
  const done = new Set();

  async function saveAsset(address) {
    if (done.has(address)) return;
    done.add(address);
    // Adında içeriğinin özeti var: önceki sürümde indiyse yeniden inmesin.
    const response = (await caches.match(address, ANY)) ?? (await download(address));
    await cache.put(address, response.clone());
    if (new URL(address).pathname.endsWith(".css")) {
      await Promise.all(assetsIn(await response.text(), address).map(saveAsset));
    }
  }

  await Promise.all([
    ...EXTRAS.map(async (path) => cache.put(path, await download(path))),
    ...PAGES.map(async (path) => {
      const response = await download(path);
      await cache.put(path, response.clone());
      await Promise.all(assetsIn(await response.text(), location.origin).map(saveAsset));
    }),
  ]);
  await self.skipWaiting();
}

/** Bir önceki sürüm de kalır; o sırada açık olan sayfa onun dosyalarını isteyebilir. */
async function activate() {
  const names = (await caches.keys()).filter((name) => name.startsWith(PREFIX));
  const old = names.filter((name) => name !== CACHE).slice(0, -1);
  await Promise.all(old.map((name) => caches.delete(name)));
  await self.clients.claim();
}

/** Önce internet, olmazsa cihazdaki kopya. */
async function fresh(request, path) {
  const saved = await (await caches.open(CACHE)).match(path, ANY);
  if (!saved) return fetch(request);
  const late = new Promise((resolve) => setTimeout(resolve, PATIENCE, saved));
  try {
    const response = await Promise.race([fetch(request), late]);
    return response.status >= 500 ? saved : response;
  } catch {
    return saved;
  }
}

/** Tekrar günü bildirimi. Metni sunucu yazar (src/app/api/gunluk/route.ts). */
function notify({ title, body }) {
  return self.registration.showNotification(title, {
    body,
    icon: "/icon-192.png",
    lang: "tr",
    // Okunmamış eski bildirimin yerine geçer.
    tag: "tekrar",
  });
}

/** Uygulama açıksa o pencereye, değilse ana sayfaya gider. */
async function openHome() {
  const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const home = windows.find((client) => new URL(client.url).pathname === "/") ?? windows[0];
  return home ? home.focus() : self.clients.openWindow("/");
}

self.addEventListener("push", (event) => event.waitUntil(notify(event.data.json())));
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(openHome());
});
self.addEventListener("install", (event) => event.waitUntil(install()));
self.addEventListener("activate", (event) => event.waitUntil(activate()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { origin, pathname } = new URL(request.url);
  if (request.method !== "GET" || origin !== location.origin) return;

  if (isAsset(pathname)) {
    event.respondWith(caches.match(request, ANY).then((saved) => saved ?? fetch(request)));
  } else if (
    (request.mode === "navigate" && PAGES.includes(pathname)) ||
    EXTRAS.includes(pathname)
  ) {
    event.respondWith(fresh(request, pathname));
  }
  // Geri kalanlar (eşitleme, mağaza, sayfa geçişi verisi) her zamanki gibi internete gider.
  // Geçiş verisi alınamazsa Next.js sayfayı baştan açar, o da yukarıdan gelir.
});
