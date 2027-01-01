"use client";

import { useSyncExternalStore } from "react";
import { canSpeak, languageName, speak, subscribeVoices } from "@/lib/speech";
import { Icon } from "./icons";

export function useCanSpeak(lang: string | null): boolean {
  return useSyncExternalStore(
    subscribeVoices,
    () => lang !== null && canSpeak(lang),
    () => false,
  );
}

/** Dil seçili ama cihazda o dilin sesi yoksa nedenini söyler. */
export function VoiceNotice({ lang }: { lang: string | null }) {
  const available = useCanSpeak(lang);
  if (!lang || available) return null;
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
      <Icon name="volume" className="size-4.5" />
    </button>
  );
}
