"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSyncExternalStore } from "react";
import { countCards } from "@/lib/cards";
import { useStore } from "@/lib/store";
import { parseKey } from "@/lib/sync-key";
import { Loading, StoreGate } from "./store-gate";
import { useJoin, useSync } from "./sync";
import { buttonStyles } from "./ui";

const subscribeHash = (listener: () => void) => {
  window.addEventListener("hashchange", listener);
  return () => window.removeEventListener("hashchange", listener);
};

/** QR kodun açtığı sayfa. Bağlantıya tıklamak tek başına hiçbir şeyi değiştirmez. */
export function JoinView() {
  const hash = useSyncExternalStore(
    subscribeHash,
    () => window.location.hash,
    () => null,
  );
  return hash === null ? <Loading /> : <StoreGate>{() => <Join hash={hash} />}</StoreGate>;
}

function Join({ hash }: { hash: string }) {
  const router = useRouter();
  const sync = useSync();
  const store = useStore();
  const key = parseKey(hash);
  const { busy, join, error } = useJoin(() => router.replace("/"));
  const count = store.status === "ready" ? countCards(store.data) : 0;
  const home = (
    <Link href="/" className={buttonStyles.secondary}>
      Gruplara dön
    </Link>
  );

  let title = "Bu cihaz eşitlensin mi?";
  let text = `Bu cihazdaki ${count} kart, diğer cihazındaki kartlarla birleşir. Bağlantı sana ait değilse devam etme.`;
  let action = (
    <button className={buttonStyles.primary} disabled={busy} onClick={() => void join(key)}>
      {busy ? "Bağlanıyor…" : "Eşitle"}
    </button>
  );
  if (!key) {
    title = "Bağlantı eksik";
    text = "QR kodu yeniden okut ya da bağlantının tamamını kopyala.";
    action = <></>;
  } else if (!busy && sync.key === key) {
    title = "Bu cihaz eşitleniyor";
    text = "Kartların diğer cihazlarınla aynı.";
    action = <></>;
  } else if (!busy && sync.key) {
    title = "Bu cihaz başka kartlarla eşitleniyor";
    text = "Önce üst bardaki Eşitle penceresinden “Bu cihazda kapat” de, sonra bağlantıyı yeniden aç.";
    action = <></>;
  }

  return (
    <main className="page-width max-w-2xl py-16">
      <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-3 text-muted">{text}</p>
      {error}
      <div className="mt-6 flex flex-wrap gap-2">
        {action}
        {home}
      </div>
    </main>
  );
}
