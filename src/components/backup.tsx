"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { countCards, mergeData, parseData, replaceData, type Data } from "@/lib/cards";
import { replaceAll, update } from "@/lib/store";
import { SyncPanel } from "./sync";
import { buttonStyles, ChoiceDialog, Modal } from "./ui";

export function downloadText(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function describe(data: Data) {
  return `${data.groups.length} grup, ${countCards(data)} kart`;
}

/** current null ise mevcut kayıt okunamıyordur; yalnızca değiştirme sunulur. */
export function ImportButton({ current }: { current: Data | null }) {
  const input = useRef<HTMLInputElement>(null);
  const [incoming, setIncoming] = useState<Data | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Aynı dosya tekrar seçilebilsin.
    event.target.value = "";
    if (!file) return;
    const data = await file.text().then(parseData, () => null);
    setIncoming(data);
    setMessage(data ? null : "Bu dosya geçerli bir yedek değil. Kartların değişmedi.");
  }

  function onChoose(choice: string | null) {
    setIncoming(null);
    if (!incoming || !choice) return;
    const ok =
      choice === "merge"
        ? update((data) => mergeData(data, incoming))
        : current
          ? update((data) => replaceData(data, incoming))
          : replaceAll(incoming);
    setMessage(ok ? "Yedek yüklendi." : "Yedek kaydedilemedi. Depolama alanı dolu olabilir.");
  }

  return (
    <>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={onFile}
      />
      <button className={buttonStyles.secondary} onClick={() => input.current?.click()}>
        Yedekten yükle
      </button>
      <p role="status" className="self-center text-sm text-muted empty:hidden">
        {message}
      </p>
      {incoming && (
        <ChoiceDialog
          title={`Yedekte ${describe(incoming)} var`}
          onChoose={onChoose}
          choices={
            current
              ? [
                  { value: "replace", label: "Hepsini değiştir", tone: "danger" },
                  { value: "merge", label: "Üzerine ekle", tone: "primary" },
                ]
              : [{ value: "replace", label: "Yedeği yükle", tone: "primary" }]
          }
        >
          {current ? (
            <>
              <p>
                <strong className="text-ink">Üzerine ekle:</strong> Yalnızca burada
                olmayan grup, kart ve cevaplar eklenir.
              </p>
              <p className="mt-2">
                <strong className="text-ink">Hepsini değiştir:</strong> Şu anki{" "}
                {describe(current)} cevap geçmişiyle birlikte silinir, yerine yedek gelir.
              </p>
            </>
          ) : (
            <p>Bozuk kaydın yerine bu yedek geçecek.</p>
          )}
        </ChoiceDialog>
      )}
    </>
  );
}

export function BackupDialog({ data, onClose }: { data: Data; onClose: () => void }) {
  function onExport() {
    const now = new Date();
    const date = [now.getFullYear(), now.getMonth() + 1, now.getDate()]
      .map((part) => String(part).padStart(2, "0"))
      .join("-");
    downloadText(`tablet-yedek-${date}.json`, JSON.stringify(data, null, 2));
  }

  return (
    <Modal title="Eşitleme ve yedek" onClose={onClose}>
      <section className="mt-5">
        <h3 className="font-semibold">Cihazlar arası eşitleme</h3>
        <SyncPanel />
      </section>
      <section className="mt-6 border-t border-line pt-5">
        <h3 className="font-semibold">Yedek</h3>
        <p className="mt-1 text-sm text-muted">
          Kartlarını ve cevaplarını dosya olarak sakla. Eşitleme kapalıyken tarayıcı verilerini
          temizlersen hepsi silinir.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button className={buttonStyles.secondary} onClick={onExport}>
            Yedeği indir
          </button>
          <ImportButton current={data} />
        </div>
      </section>
      <div className="mt-6 flex justify-end">
        <button className={buttonStyles.secondary} onClick={onClose}>
          Kapat
        </button>
      </div>
    </Modal>
  );
}
