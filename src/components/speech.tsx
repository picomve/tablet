"use client";

import { useSyncExternalStore } from "react";
import {
  canSpeak,
  dismissSpeechError,
  languageName,
  readAutoSpeech,
  readSpeech,
  serverSpeech,
  setAutoSpeech,
  speak,
  speechKey,
  subscribeSpeech,
  subscribeVoices,
} from "@/lib/speech";
import { Icon } from "./icons";
import { buttonStyles } from "./ui";

export function useCanSpeak(lang: string | null): boolean {
  return useSyncExternalStore(
    subscribeVoices,
    () => lang !== null && canSpeak(lang),
    () => false,
  );
}

const useSpeech = () => useSyncExternalStore(subscribeSpeech, readSpeech, serverSpeech);

export const useAutoSpeech = () =>
  useSyncExternalStore(subscribeSpeech, readAutoSpeech, () => true);

/** Yazılanların kendiliğinden okunmasını açıp kapatır. */
export function AutoSpeechToggle() {
  const on = useAutoSpeech();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Yazdıkça seslendir"
      title="Yazdıkça seslendir"
      className={`${buttonStyles.secondary} shrink-0 ${on ? "" : "text-muted!"}`}
      // Yazı alanı odağını kaybetmesin.
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => setAutoSpeech(!on)}
    >
      <Icon name={on ? "volume" : "mute"} className="size-4.5" /> {on ? "Ses açık" : "Ses kapalı"}
    </button>
  );
}

/** Ses simgesi; kendi metni okunurken yanıp söner, böylece dokunuşun alındığı belli olur. */
export function SpeakIcon({ texts, className }: { texts: string[]; className: string }) {
  const { key, status } = useSpeech();
  const busy = key === speechKey(texts) && (status === "waiting" || status === "speaking");
  return (
    <Icon
      name="volume"
      className={`${className} ${busy ? "animate-pulse text-accent motion-reduce:animate-none" : ""}`}
    />
  );
}

/** Sesin cihaza nereden indirileceği. */
function downloadHint(name: string): string {
  if (/Android/.test(navigator.userAgent)) {
    return `Ayarlar’da “metin okuma” diye ara, Google’ın ses motorunu seç ve ${name} sesini indir.`;
  }
  if (/Windows/.test(navigator.userAgent)) {
    return `Windows Ayarları’nda Zaman ve dil → Konuşma bölümünden ${name} sesini ekle, sonra tarayıcıyı kapatıp aç.`;
  }
  return `Cihazının ses ya da dil ayarlarından ${name} sesini indir.`;
}

/** Ses başlamadıysa nedenini ve ne yapılacağını söyler. */
export function SpeechError() {
  const { status, lang, error } = useSpeech();
  if (status !== "failed") return null;
  const name = languageName(lang);
  return (
    <div
      role="alert"
      className="fixed inset-x-4 top-4 z-20 mx-auto max-w-md rounded-xl border border-miss bg-surface p-4 text-sm text-ink shadow-xl shadow-black/20"
    >
      <p className="font-semibold">Ses çalınamadı</p>
      <p className="mt-1 text-muted">
        {error === "offline"
          ? `İnternet yok ve cihazında ${name} sesi yüklü değil.`
          : `Cihazında ${name} sesi yüklü olmayabilir.`}{" "}
        {downloadHint(name)}
      </p>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-xs text-muted">Kod: {error}</p>
        <button type="button" className={buttonStyles.secondary} onClick={dismissSpeechError}>
          Tamam
        </button>
      </div>
    </div>
  );
}

/** Dil seçili ama cihazda o dilin sesi yoksa nedenini söyler. */
export function VoiceNotice({ lang }: { lang: string | null }) {
  const available = useCanSpeak(lang);
  if (!lang) return null;
  if (available) return <SpeechError />;
  const name = languageName(lang);
  return (
    <p className="rounded-lg border border-line px-4 py-3 text-sm text-muted">
      Bu tarayıcıda {name} ses yok, kartlar okunamıyor. Chrome ya da Edge ile dene veya
      cihazının dil ayarlarından {name} sesini indir.
    </p>
  );
}

export function SpeakIconButton({
  texts,
  lang,
  label,
  className,
}: {
  texts: string[];
  lang: string;
  label: string;
  className: string;
}) {
  return (
    <button
      type="button"
      aria-label={`Dinle: ${label}`}
      title="Dinle"
      className={className}
      onClick={() => speak(texts, lang)}
    >
      <SpeakIcon texts={texts} className="size-4.5" />
    </button>
  );
}
