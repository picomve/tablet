"use client";

import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Data } from "@/lib/cards";
import { update } from "@/lib/store";

const base =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors";

export const buttonStyles = {
  primary: `${base} bg-accent text-on-accent hover:bg-accent/85 disabled:bg-soft disabled:text-muted`,
  secondary: `${base} border border-line bg-surface text-ink hover:border-accent`,
  danger: `${base} border border-miss/40 bg-surface text-miss hover:border-miss`,
};

/** Yalnızca simge içeren düğmeler; her zaman aria-label ile kullanılır. */
export const iconButtonStyles =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors";

export const fieldStyles =
  "w-full min-w-0 rounded-lg border border-line bg-paper px-3 py-2.5 text-base text-ink placeholder:text-muted";

/** Klavye ipucu; yalnızca fare kullanılan cihazlarda görünür. */
export function Key({ children }: { children: string }) {
  return (
    <kbd
      aria-hidden
      className="hidden rounded border border-current/40 px-1.5 font-sans text-xs pointer-fine:inline"
    >
      {children}
    </kbd>
  );
}

/** Klasör renginin sırası; globals.css'teki data-tone değerleriyle eşleşir. */
export function toneOf(index: number) {
  return Math.max(index, 0) % 5;
}

/** Render edildiği sürece açık kalan pencere. Esc onClose'u çağırır. */
export function Modal({
  title,
  description,
  wide = false,
  onClose,
  children,
}: {
  title: string;
  description?: ReactNode;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    // Kapanırken odak, pencereyi açan düğmeye geri döner.
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // Dosya seçicisinden vazgeçmek de "cancel" yayar; o pencereyi kapatmasın.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] ${wide ? "max-w-180" : "max-w-110"} rounded-2xl border border-line bg-surface p-7 text-ink shadow-2xl shadow-black/20`}
    >
      <h2 id={titleId} className="text-2xl font-semibold tracking-tight break-words">
        {title}
      </h2>
      {description && <div className="mt-2 text-sm text-muted">{description}</div>}
      {children}
    </dialog>
  );
}

type Choice = { value: string; label: string; tone: keyof typeof buttonStyles };

/** Onay penceresi. Vazgeçilirse (Esc dahil) onChoose(null) çağrılır. */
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
  return (
    <Modal title={title} description={children} onClose={() => onChoose(null)}>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          data-autofocus
          className={buttonStyles.secondary}
          onClick={() => onChoose(null)}
        >
          Vazgeç
        </button>
        {choices.map((choice) => (
          <button
            key={choice.value}
            type="button"
            className={buttonStyles[choice.tone]}
            onClick={() => onChoose(choice.value)}
          >
            {choice.label}
          </button>
        ))}
      </div>
    </Modal>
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
    <p role="alert" className="mt-4 rounded-lg border border-miss px-4 py-3 text-sm text-miss">
      Kaydedilemedi. Tarayıcının depolama alanı dolmuş olabilir. Yedeğini indirip
      kullanmadığın grupları silmeyi dene.
    </p>
  ) : null;
  return { save, saveError };
}
