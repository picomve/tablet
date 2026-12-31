"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Data } from "@/lib/cards";
import { update } from "@/lib/store";

const base =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium transition-colors";

export const buttonStyles = {
  primary: `${base} bg-accent text-on-accent hover:bg-accent/85`,
  secondary: `${base} border border-line bg-surface text-ink hover:border-accent`,
  quiet: `${base} text-muted hover:text-ink`,
  danger: `${base} text-miss hover:bg-miss/10`,
};

export const inputStyles =
  "min-h-11 w-full min-w-0 rounded-lg border border-line bg-surface px-3 text-ink placeholder:text-muted";

type Choice = { value: string; label: string; tone: keyof typeof buttonStyles };

/** Render edildiği anda açılır. Vazgeçilirse (Esc dahil) onChoose(null) çağrılır. */
export function ChoiceDialog({
  title,
  children,
  choices,
  onChoose,
}: {
  title: string;
  children: ReactNode;
  choices: Choice[];
  onChoose: (value: string | null) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  // Tarayıcı "close" olayını geciktirebildiği için seçim tıklama anında işlenir.
  function choose(value: string | null) {
    ref.current?.close();
    onChoose(value);
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        choose(null);
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-surface p-6 text-ink"
    >
      <h2 id="dialog-title" className="font-display text-xl font-semibold break-words">
        {title}
      </h2>
      <div className="mt-2 text-muted">{children}</div>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button type="button" className={buttonStyles.quiet} onClick={() => choose(null)}>
          Vazgeç
        </button>
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className={buttonStyles[choice.tone]}
            onClick={() => choose(choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </dialog>
  );
}

/** Değişikliği kaydeder; kaydedilemezse gösterilecek uyarıyı da verir. */
export function useSave() {
  const [failed, setFailed] = useState(false);
  function save(change: (data: Data) => Data): boolean {
    const ok = update(change);
    setFailed(!ok);
    return ok;
  }
  const saveError = failed ? (
    <p role="alert" className="rounded-lg border border-miss px-4 py-3 text-miss">
      Kaydedilemedi. Tarayıcının depolama alanı dolmuş olabilir. Yedeğini indirip
      kullanmadığın grupları silmeyi dene.
    </p>
  ) : null;
  return { save, saveError };
}
