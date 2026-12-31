"use client";

import { useState, type ReactNode } from "react";
import type { Data } from "@/lib/cards";
import { sampleData } from "@/lib/sample";
import { replaceAll, useStore } from "@/lib/store";
import { downloadText, ImportButton } from "./backup";
import { buttonStyles, ChoiceDialog } from "./ui";

export function Loading() {
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10 text-muted">Yükleniyor…</main>
  );
}

/** Kartlar okunabiliyorsa içeriği, okunamıyorsa nedenini gösterir. */
export function StoreGate({ children }: { children: (data: Data) => ReactNode }) {
  const state = useStore();

  if (state.status === "loading") return <Loading />;
  if (state.status === "ready") return children(state.data);

  if (state.status === "unavailable") {
    return (
      <main className="mx-auto w-full max-w-xl px-5 py-16">
        <h1 className="font-display text-3xl font-bold">Kartlara erişilemiyor</h1>
        <p className="mt-3 text-muted">
          Tarayıcın bu sitenin veri saklamasına izin vermiyor. Site verilerine izin
          verip sayfayı yenile.
        </p>
      </main>
    );
  }

  return <Corrupt raw={state.raw} />;
}

function Corrupt({ raw }: { raw: string }) {
  const [confirming, setConfirming] = useState(false);

  return (
    <main className="mx-auto w-full max-w-xl px-5 py-16">
      <h1 className="font-display text-3xl font-bold">Kayıtlı kartlar okunamadı</h1>
      <p className="mt-3 text-muted">
        Kayıt bozulmuş görünüyor. Hiçbir şey silinmedi. Önce bozuk kaydı indir, sonra
        bir yedeğin varsa onu yükle.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <button
          className={buttonStyles.secondary}
          onClick={() => downloadText("tablet-bozuk-kayit.txt", raw)}
        >
          Bozuk kaydı indir
        </button>
        <ImportButton current={null} />
        <button className={buttonStyles.danger} onClick={() => setConfirming(true)}>
          Baştan başla
        </button>
      </div>
      {confirming && (
        <ChoiceDialog
          title="Baştan başlansın mı?"
          choices={[{ value: "reset", label: "Kaydı sil ve başla", tone: "danger" }]}
          onChoose={(choice) => {
            setConfirming(false);
            if (choice) replaceAll(sampleData);
          }}
        >
          <p>
            Bozuk kayıt silinir, yerine örnek kartlar gelir. Bu işlem geri alınamaz.
          </p>
        </ChoiceDialog>
      )}
    </main>
  );
}
