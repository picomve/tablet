"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  hideInstall,
  install,
  readInstall,
  subscribeInstall,
  watchInstall,
  type InstallOffer,
} from "@/lib/install";
import { paintBrowser } from "@/lib/theme";
import { Icon } from "./icons";
import { buttonStyles } from "./ui";

/** Her sayfada çalışır, hiçbir şey çizmez. */
export function InstallRunner() {
  useEffect(() => {
    paintBrowser();
    return watchInstall();
  }, []);
  return null;
}

/** Ana sayfadaki kurma önerisi; kuruluysa ya da kapatıldıysa görünmez. */
export function InstallCard() {
  const offer = useSyncExternalStore(
    subscribeInstall,
    readInstall,
    (): InstallOffer => "none",
  );
  if (offer === "none") return null;
  return (
    <section
      aria-label="Uygulamayı kur"
      className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-line bg-surface p-4"
    >
      <Icon name="download" className="size-6 text-accent" />
      <div className="min-w-0 flex-1 basis-52">
        <p className="font-semibold">Uygulama olarak kur</p>
        <p className="mt-0.5 text-sm text-muted">
          {offer === "ios"
            ? "Safari’de paylaş menüsünden “Ana Ekrana Ekle”yi seç. Kartların oraya kendiliğinden geçmez; önce Eşitle’yi aç."
            : "Kendi simgesiyle açılır, internet yokken de çalışır."}
        </p>
      </div>
      <div className="ml-auto flex gap-2">
        <button className={buttonStyles.secondary} onClick={hideInstall}>
          {offer === "ios" ? "Tamam" : "Şimdi değil"}
        </button>
        {offer === "prompt" && (
          <button className={buttonStyles.primary} onClick={() => void install()}>
            Kur
          </button>
        )}
      </div>
    </section>
  );
}
