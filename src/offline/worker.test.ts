import { globSync, readFileSync } from "node:fs";
import { beforeEach, expect, it } from "vitest";

const SITE = "https://tablet.test";
const source = readFileSync(new URL("./worker.js", import.meta.url), "utf8");
const pages = ["/", "/grup", "/oyna", "/istatistik", "/magaza", "/esitle"];

let server: Map<string, string>;
let online: boolean;
let requests: string[];
let shown: string[];
let opened: string[];
let windows: { url: string; focus: () => void }[];
let stores: Map<string, Map<string, Response>>;

const keyOf = (address: string | { url: string }) =>
  new URL(typeof address === "string" ? address : address.url, SITE).href;

const caches = {
  open: async (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const store = stores.get(name)!;
    return {
      put: async (key: string, value: Response) => void store.set(keyOf(key), value),
      match: async (key: string) => store.get(keyOf(key))?.clone(),
    };
  },
  match: async (key: string | { url: string }) => {
    for (const store of stores.values()) {
      const hit = store.get(keyOf(key));
      if (hit) return hit.clone();
    }
  },
  keys: async () => [...stores.keys()],
  delete: async (name: string) => stores.delete(name),
};

async function fetchFake(address: string | { url: string }) {
  const url = new URL(keyOf(address));
  requests.push(url.pathname);
  if (!online) throw new TypeError("offline");
  const body = server.get(url.pathname);
  return new Response(body ?? "", { status: body === undefined ? 404 : 200 });
}

/** Service worker'ı sahte bir tarayıcıda çalıştırır. */
function start(version: string) {
  const handlers: Record<string, (event: object) => void> = {};
  const self = {
    addEventListener: (type: string, handler: (event: object) => void) => {
      handlers[type] = handler;
    },
    skipWaiting: async () => {},
    clients: {
      claim: async () => {},
      matchAll: async () => windows,
      openWindow: async (path: string) => void opened.push(path),
    },
    registration: {
      showNotification: async (title: string, { body }: { body: string }) =>
        void shown.push(`${title} ${body}`),
    },
  };
  new Function("VERSION", "self", "caches", "fetch", "location", source)(
    version,
    self,
    caches,
    fetchFake,
    new URL(SITE),
  );
  const run = (type: string, event = {}) => {
    let work: Promise<void> = Promise.resolve();
    handlers[type]({ ...event, waitUntil: (promise: Promise<void>) => (work = promise) });
    return work;
  };
  return {
    install: () => run("install"),
    activate: () => run("activate"),
    push: (message: object) => run("push", { data: { json: () => message } }),
    click: () => run("notificationclick", { notification: { close: () => {} } }),
    /** Cevabın metni; service worker karışmıyorsa null. */
    get: async (path: string, mode = "cors", method = "GET") => {
      let answer: Promise<Response> | null = null;
      handlers.fetch({
        request: { url: SITE + path, mode, method },
        respondWith: (response: Promise<Response>) => (answer = response),
      });
      return answer && (await (await (answer as Promise<Response>)).text());
    },
  };
}

beforeEach(() => {
  online = true;
  requests = [];
  shown = [];
  opened = [];
  windows = [];
  stores = new Map();
  server = new Map([
    ...pages.map((path): [string, string] => [
      path,
      `${path}<link href="/_next/static/a.css"><script>f("\\"/_next/static/app.js\\"")</script>`,
    ]),
    ["/_next/static/a.css", "src:url(media/font.woff2)"],
    ["/_next/static/media/font.woff2", "font"],
    ["/_next/static/app.js", "v1"],
    ["/manifest.webmanifest", "{}"],
    ["/icon.svg", "<svg>"],
  ]);
});

it("internet kesilince bütün sayfalar, kodlar ve yazı tipleri cihazdan gelir", async () => {
  const worker = start("1");
  await worker.install();
  online = false;
  for (const path of pages) {
    expect(await worker.get(`${path}?id=x&karistir=1`, "navigate")).toContain(path);
  }
  expect(await worker.get("/_next/static/app.js")).toBe("v1");
  expect(await worker.get("/_next/static/media/font.woff2")).toBe("font");
});

it("internet varken sayfanın yenisi gelir", async () => {
  const worker = start("1");
  await worker.install();
  server.set("/", "yeni");
  expect(await worker.get("/", "navigate")).toBe("yeni");
});

it("eşitleme, mağaza ve sayfa geçişi verisine karışmaz", async () => {
  const worker = start("1");
  await worker.install();
  expect(await worker.get("/api/esitle")).toBeNull();
  expect(await worker.get("/api/magaza?id=x")).toBeNull();
  expect(await worker.get("/grup?id=x&_rsc=abc")).toBeNull();
  expect(await worker.get("/", "navigate", "POST")).toBeNull();
});

it("bir dosya inmezse kurulmaz", async () => {
  server.delete("/_next/static/app.js");
  await expect(start("1").install()).rejects.toThrow("404");
});

it("yeni sürüm değişmeyen dosyaları yeniden indirmez, en eskileri siler", async () => {
  for (const version of ["1", "2"]) {
    const worker = start(version);
    await worker.install();
    await worker.activate();
  }
  expect(requests.filter((path) => path === "/_next/static/app.js")).toHaveLength(1);
  const worker = start("3");
  await worker.install();
  await worker.activate();
  expect([...stores.keys()]).toEqual(["tablet-site-2", "tablet-site-3"]);
});

it("bildirimi gösterir; dokununca açık pencereye, yoksa ana sayfaya gider", async () => {
  const worker = start("1");
  await worker.push({ title: "Tekrar günü", body: "2 metin" });
  expect(shown).toEqual(["Tekrar günü 2 metin"]);
  await worker.click();
  expect(opened).toEqual(["/"]);
  const focused: string[] = [];
  windows = ["/grup", "/"].map((path) => ({ url: SITE + path, focus: () => void focused.push(path) }));
  await worker.click();
  expect([focused, opened]).toEqual([["/"], ["/"]]);
});

it("listede uygulamanın bütün sayfaları var", () => {
  const app = new URL("../app/", import.meta.url);
  const found = globSync("**/page.tsx", { cwd: app })
    .map((file) => file.replaceAll("\\", "/").replace(/\([^)]*\)\//g, ""))
    .map((file) => `/${file.replace(/\/?page\.tsx$/, "")}`);
  expect(found.sort()).toEqual([...pages].sort());
});
