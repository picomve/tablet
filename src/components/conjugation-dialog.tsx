"use client";

import { TENSES, type VerbForm } from "@/lib/french-verbs";
import { speak } from "@/lib/speech";
import { SpeakIcon, SpeechError, useCanSpeak } from "./speech";
import { buttonStyles, Modal } from "./ui";

export function ConjugationDialog({
  verb,
  forms,
  lang,
  onClose,
}: {
  verb: string;
  forms: VerbForm[];
  lang: string;
  onClose: () => void;
}) {
  const audible = useCanSpeak(lang);
  return (
    <Modal
      title={verb}
      description={audible ? "Dinlemek için bir çekime dokun." : undefined}
      wide
      onClose={onClose}
    >
      <div className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">
        {TENSES.map((tense) => (
          <section key={tense.id}>
            <h3 className="text-sm font-semibold">
              {tense.name} <span className="font-normal text-muted">({tense.french})</span>
            </h3>
            <ul className="mt-2 divide-y divide-line rounded-lg border border-line">
              {forms
                .filter((form) => form.tense === tense.id)
                .map((form) => (
                  <li key={form.text}>
                    <button
                      type="button"
                      disabled={!audible}
                      onClick={() => speak([form.spoken], lang)}
                      className="flex min-h-11 w-full items-center gap-2 px-3 py-1.5 text-left transition-colors enabled:hover:bg-soft enabled:active:bg-soft"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">{form.text}</span>
                        <span className="block text-sm text-muted">{form.turkish}</span>
                      </span>
                      {audible && <SpeakIcon texts={[form.spoken]} className="size-4" />}
                    </button>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
      <SpeechError />
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          className={buttonStyles.secondary}
          onClick={onClose}
        >
          Kapat
        </button>
      </div>
    </Modal>
  );
}
