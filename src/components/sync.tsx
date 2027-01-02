"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { encode } from "uqr";
import {
  joinSync,
  leaveSync,
  readSync,
  serverSync,
  startSync,
  subscribeSync,
  syncNow,
  watchSync,
  type SyncState,
} from "@/lib/sync";
import { keyLink, parseKey } from "@/lib/sync-key";
import { buttonStyles, fieldStyles } from "./ui";

export const useSync = () => useSyncExternalStore(subscribeSync, readSync, serverSync);

/** Kök yerleşimde durur; hangi sayfa açık olursa olsun eşitler. */
export function SyncRunner() {
  useEffect(() => watchSync(), []);
  return null;
}

const JOIN_ERRORS = {
  missing: "Bu koda ait kart bulunamadı. Kodu diğer cihazdan yeniden kopyala.",
  failed: "Bağlanılamadı. İnternetini kontrol edip yeniden dene.",
};

export function useJoin(onJoined: () => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function join(key: string | null) {
    if (!key) {
      setError("Bu geçerli bir eşitleme kodu değil.");
      return;
    }
    setBusy(true);
    setError(null);
    const result = await joinSync(key);
    setBusy(false);
    if (result === "ok") onJoined();
    else setError(JOIN_ERRORS[result]);
  }
  return {
    busy,
    join,
    error: error && (
      <p role="alert" className="mt-3 text-sm text-miss">
        {error}
      </p>
    ),
  };
}

function statusText({ status, at }: SyncState) {
  if (status === "syncing" || status === "idle") return "Eşitleniyor…";
  if (status === "offline") return "İnternet yok. Bağlantı gelince kendiliğinden eşitlenir.";
  if (status === "error") return "Eşitlenemedi. Kartların bu cihazda güvende.";
  const time = new Date(at!).toLocaleTimeString("tr-TR", { hour: "2-digit", minute: "2-digit" });
  return `Açık. Son eşitleme: ${time}`;
}

export function SyncPanel() {
  const sync = useSync();
  return sync.key ? <SyncOn sync={sync} syncKey={sync.key} /> : <SyncOff />;
}

function SyncOff() {
  const [entering, setEntering] = useState(false);
  const [code, setCode] = useState("");
  const { busy, join, error } = useJoin(() => {});

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void join(parseKey(code));
  }

  return (
    <>
      <p className="mt-1 text-sm text-muted">
        Telefonunda ve bilgisayarında aynı kartları ve istatistikleri gör. Hesap ya da şifre
        gerekmez.
      </p>
      {entering ? (
        <form onSubmit={onSubmit} className="mt-4">
          <label className="grid gap-1.5 text-sm font-semibold">
            Diğer cihazdaki kod ya da bağlantı
            <input
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              className={`${fieldStyles} font-normal`}
            />
          </label>
          {error}
          <p className="mt-3 text-sm text-muted">
            Bu cihazdaki kartlar oradakilerle birleşir.
          </p>
          <div className="mt-4 flex gap-2">
            <button className={buttonStyles.primary} disabled={busy || !code.trim()}>
              {busy ? "Bağlanıyor…" : "Bağlan"}
            </button>
            <button
              type="button"
              className={buttonStyles.secondary}
              onClick={() => setEntering(false)}
            >
              Geri
            </button>
          </div>
        </form>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={buttonStyles.primary} onClick={() => void startSync()}>
            Eşitlemeyi aç
          </button>
          <button className={buttonStyles.secondary} onClick={() => setEntering(true)}>
            Kodum var
          </button>
        </div>
      )}
    </>
  );
}

function SyncOn({ sync, syncKey }: { sync: SyncState; syncKey: string }) {
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState<"ok" | "failed" | null>(null);
  const link = keyLink(syncKey);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied("ok");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <>
      <p role="status" className="mt-1 text-sm text-muted">
        {statusText(sync)}
      </p>
      {adding && (
        <div className="mt-4">
          <p className="text-sm">Diğer cihazının kamerasıyla okut ya da bağlantıyı orada aç.</p>
          <QrCode text={link} />
          <p className="text-sm break-all text-muted select-all">{link}</p>
          <p className="mt-3 text-sm text-muted">
            Bu bağlantı şifre yerine geçer: kimdeyse kartlarını görür ve değiştirir. Kendin için
            güvenli bir yere not et, kaybolursa yenisi verilemez.
          </p>
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {adding ? (
          <button className={buttonStyles.primary} onClick={onCopy}>
            Bağlantıyı kopyala
          </button>
        ) : (
          <button className={buttonStyles.primary} onClick={() => setAdding(true)}>
            Cihaz ekle
          </button>
        )}
        <button className={buttonStyles.secondary} onClick={() => void syncNow()}>
          Şimdi eşitle
        </button>
        <button className={buttonStyles.secondary} onClick={leaveSync}>
          Bu cihazda kapat
        </button>
        <span role="status" className="text-sm text-muted">
          {copied === "ok" && "Kopyalandı."}
          {copied === "failed" && "Kopyalanamadı, yukarıdan seçip kopyala."}
        </span>
      </div>
    </>
  );
}

/** Koyu temada da siyah-beyaz kalır; kameralar ters renkli kodu okuyamayabilir. */
function QrCode({ text }: { text: string }) {
  const { data, size } = encode(text, { border: 3 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label="Eşitleme bağlantısının QR kodu"
      shapeRendering="crispEdges"
      className="mx-auto my-4 size-56 rounded-lg bg-white"
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
