"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  disableReminder,
  enableReminder,
  readReminder,
  subscribeReminder,
  watchReminder,
  type ReminderState,
} from "@/lib/reminder";
import { buttonStyles } from "./ui";

/** Her sayfada çalışır, hiçbir şey çizmez. */
export function ReminderRunner() {
  useEffect(() => watchReminder(), []);
  return null;
}

const TEXTS: Record<Exclude<ReminderState, "none">, string> = {
  install: "Bildirim almak için önce uygulamayı ana ekranına ekle.",
  blocked: "Bildirimlere izin verilmemiş. Tarayıcının site ayarlarından izin verebilirsin.",
  off: "Tekrar günü gelince uygulama kapalıyken de haber verilsin mi?",
  busy: "Bildirimler açılıyor…",
  failed: "Bildirimler açılamadı. İnternetini kontrol edip yeniden dene.",
  on: "Tekrar günü gelince sabah 9 gibi bu cihaza bildirim gelir.",
};

/** Tekrarlar listesinin altındaki bildirim satırı. */
export function ReminderRow() {
  const state = useSyncExternalStore(
    subscribeReminder,
    readReminder,
    (): ReminderState => "none",
  );
  if (state === "none") return null;
  const canEnable = state === "off" || state === "failed";
  return (
    <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p role="status" className="min-w-0 flex-1 basis-60 text-sm text-muted">
        {TEXTS[state]}
      </p>
      {canEnable && (
        <button className={buttonStyles.secondary} onClick={() => void enableReminder()}>
          Bildirimleri aç
        </button>
      )}
      {state === "on" && (
        <button className={buttonStyles.secondary} onClick={() => void disableReminder()}>
          Bildirimleri kapat
        </button>
      )}
    </div>
  );
}
