"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { deleteCard, deleteGroup, groupLang, type Card, type Group } from "@/lib/cards";
import { verbForms, type VerbForm } from "@/lib/french-verbs";
import { playHref, ROUND_SIZE } from "@/lib/play";
import { isText } from "@/lib/recite";
import { strugglingCards, successRate, tally } from "@/lib/stats";
import { ConjugationDialog } from "./conjugation-dialog";
import { CardDialog, GroupDialog } from "./dialogs";
import { GroupBand } from "./group-band";
import { Icon } from "./icons";
import { TextParts } from "./recite-view";
import { SpeakIconButton, useCanSpeak, VoiceNotice } from "./speech";
import { tallyText } from "./stats-view";
import { StoreGate } from "./store-gate";
import { buttonStyles, ChoiceDialog, iconButtonStyles, toneOf, useSave } from "./ui";

export function GroupMissing() {
  return (
    <main className="page-width py-16">
      <h1 className="text-3xl font-semibold tracking-tight">Bu grup bulunamadı</h1>
      <p className="mt-3 text-muted">
        Silinmiş ya da başka bir tarayıcıda oluşturulmuş olabilir.
      </p>
      <Link href="/" className={`${buttonStyles.primary} mt-6`}>
        Gruplara dön
      </Link>
    </main>
  );
}

export function GroupView() {
  const id = useSearchParams().get("id");
  const router = useRouter();
  const { save, saveError } = useSave();
  const [leaving, setLeaving] = useState(false);

  function onDelete() {
    if (!id) return;
    if (save((data) => deleteGroup(data, id))) {
      setLeaving(true);
      router.replace("/");
    }
  }

  return (
    <StoreGate>
      {(data) => {
        const index = data.groups.findIndex((g) => g.id === id);
        if (index >= 0) {
          return (
            <GroupScreen
              key={id}
              group={data.groups[index]}
              tone={toneOf(index)}
              onDelete={onDelete}
              deleteError={saveError}
            />
          );
        }
        return leaving ? null : <GroupMissing />;
      }}
    </StoreGate>
  );
}

type OpenDialog =
  | { kind: "rename" | "deleteGroup" | "newCard" }
  | { kind: "editCard" | "deleteCard"; card: Card }
  | { kind: "forms"; card: Card; forms: VerbForm[] };

function GroupScreen({
  group,
  tone,
  onDelete,
  deleteError,
}: {
  group: Group;
  tone: number;
  onDelete: () => void;
  deleteError: ReactNode;
}) {
  const { save, saveError } = useSave();
  const [open, setOpen] = useState<OpenDialog | null>(null);
  const close = () => setOpen(null);
  const hasCards = group.cards.length > 0;
  const text = isText(group);
  const long = group.cards.length > ROUND_SIZE;
  const rate = successRate(tally(group.cards));
  const struggling = strugglingCards(group.cards).length;
  const lang = groupLang(group);
  const audible = useCanSpeak(lang);

  function formsOpener(card: Card) {
    const forms = lang?.startsWith("fr") ? verbForms(card.front) : null;
    return forms ? () => setOpen({ kind: "forms", card, forms }) : undefined;
  }

  return (
    <>
      <GroupBand tone={tone} title={group.name} backHref="/" backLabel="Gruplara dön" heading>
        <button
          className={`${iconButtonStyles} hover:bg-surface`}
          aria-label="Grubu düzenle"
          title={text ? "Adı, metni ve seslendirme" : "Adı ve seslendirme"}
          onClick={() => setOpen({ kind: "rename" })}
        >
          <Icon name="pencil" />
        </button>
        <button
          className={`${iconButtonStyles} hover:bg-surface hover:text-miss`}
          aria-label="Grubu sil"
          title="Grubu sil"
          onClick={() => setOpen({ kind: "deleteGroup" })}
        >
          <Icon name="trash" />
        </button>
      </GroupBand>

      <main className="page-width py-7">
        {text && <TextParts group={group} />}
        {!text && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
            <div className="flex items-baseline gap-3">
              <h2 className="text-2xl font-semibold tracking-tight">Grup kartları</h2>
              <p className="text-sm text-muted">
                {group.cards.length} kart{rate !== null && ` · %${rate} bildin`}
              </p>
            </div>
            {hasCards && (
              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/istatistik?id=${group.id}`}
                  className={buttonStyles.secondary}
                >
                  <Icon name="chart" className="size-4" /> İstatistikler
                </Link>
                {struggling > 0 && (
                  <Link
                    href={`/oyna?id=${group.id}&zor=1`}
                    className={buttonStyles.secondary}
                  >
                    Zorlandıklarımı oynat ({struggling})
                  </Link>
                )}
                <Link
                  href={`/oyna?id=${group.id}&karistir=1`}
                  className={buttonStyles.secondary}
                >
                  <Icon name="shuffle" className="size-4" /> Karıştırarak oynat
                </Link>
                {long && (
                  <Link href={`/oyna?id=${group.id}`} className={buttonStyles.secondary}>
                    Hepsini oynat
                  </Link>
                )}
                <Link href={playHref(group)} className={buttonStyles.primary}>
                  <Icon name="play" className="size-4" /> {long ? `${ROUND_SIZE} kart oyna` : "Oynat"}
                </Link>
              </div>
            )}
          </div>
        )}
        {saveError ?? deleteError}
        {hasCards && (
          <div className="mt-4 empty:hidden">
            <VoiceNotice lang={lang} />
          </div>
        )}

        {text ? null : hasCards ? (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {group.cards.map((card, index) => (
              <CardTile
                key={card.id}
                card={card}
                number={index + 1}
                speakLang={audible ? lang : null}
                onForms={formsOpener(card)}
                onEdit={() => setOpen({ kind: "editCard", card })}
                onDelete={() => setOpen({ kind: "deleteCard", card })}
              />
            ))}
          </ul>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-line p-8">
            <p className="text-muted">Bu grupta henüz kart yok.</p>
            <button
              className={`${buttonStyles.primary} mt-4`}
              onClick={() => setOpen({ kind: "newCard" })}
            >
              <Icon name="plus" className="size-4" /> İlk kartı ekle
            </button>
          </div>
        )}
      </main>

      {open?.kind === "rename" && <GroupDialog group={group} onClose={close} />}
      {open?.kind === "newCard" && (
        <CardDialog groups={[group]} groupId={group.id} onClose={close} />
      )}
      {open?.kind === "editCard" && (
        <CardDialog groups={[group]} groupId={group.id} card={open.card} onClose={close} />
      )}
      {open?.kind === "forms" && lang && (
        <ConjugationDialog
          verb={open.card.front}
          forms={open.forms}
          lang={lang}
          onClose={close}
        />
      )}
      {open?.kind === "deleteGroup" && (
        <ChoiceDialog
          title={`“${group.name}” silinsin mi?`}
          choices={[{ value: "delete", label: "Grubu sil", tone: "danger" }]}
          onChoose={(choice) => {
            close();
            if (choice) onDelete();
          }}
        >
          <p>
            İçindeki {group.cards.length} {text ? "bölüm" : "kart"} ve cevap geçmişi de silinir. Bu işlem geri
            alınamaz.
          </p>
        </ChoiceDialog>
      )}
      {open?.kind === "deleteCard" && (
        <ChoiceDialog
          title={`“${open.card.front}” silinsin mi?`}
          choices={[{ value: "delete", label: "Kartı sil", tone: "danger" }]}
          onChoose={(choice) => {
            close();
            if (choice) save((data) => deleteCard(data, group.id, open.card.id));
          }}
        >
          <p>Cevap geçmişi de silinir. Bu işlem geri alınamaz.</p>
        </ChoiceDialog>
      )}
    </>
  );
}

function CardTile({
  card,
  number,
  speakLang,
  onForms,
  onEdit,
  onDelete,
}: {
  card: Card;
  number: number;
  /** Okunabiliyorsa dil, yoksa null. */
  speakLang: string | null;
  /** Yalnızca çekimi bilinen fiillerde. */
  onForms?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const label = "text-xs font-semibold text-accent";
  const text = "break-words whitespace-pre-line";
  return (
    <li className="flex flex-col overflow-hidden rounded-xl border border-line bg-surface [contain-intrinsic-size:auto_17rem] [content-visibility:auto]">
      <div className="min-h-32 flex-1 border-b border-line p-4 pt-5">
        <div className="flex items-center justify-between">
          <p className={label}>önü</p>
          <p className="rounded-full bg-soft px-2 py-0.5 text-xs font-semibold tabular-nums">
            {String(number).padStart(2, "0")}
          </p>
        </div>
        <p className={`mt-3 ${text} ${card.front.length > 60 ? "text-lg" : "text-2xl"}`}>
          {card.front}
        </p>
      </div>
      <div className="flex min-h-32 flex-col bg-back p-4">
        <p className={label}>arkası</p>
        <p className={`mt-2 ${text}`}>{card.back}</p>
        {card.answers && (
          <p className="mt-2 mb-1 text-sm text-muted">{tallyText(tally([card]))}</p>
        )}
        <div className="mt-auto -mx-2 -mb-2 flex justify-end text-muted">
          {speakLang && (
            <SpeakIconButton
              texts={[card.front]}
              lang={speakLang}
              label={card.front}
              className={`${iconButtonStyles} hover:bg-surface hover:text-ink active:bg-surface`}
            />
          )}
          {onForms && (
            <button
              className="mr-auto inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold transition-colors hover:bg-surface hover:text-ink"
              aria-label={`Çekimler: ${card.front}`}
              onClick={onForms}
            >
              <Icon name="list" className="size-4.5" /> Çekimler
            </button>
          )}
          {!onForms && <span className="mr-auto" />}
          <button
            className={`${iconButtonStyles} hover:bg-surface hover:text-ink`}
            aria-label={`Düzenle: ${card.front}`}
            title="Düzenle"
            onClick={onEdit}
          >
            <Icon name="pencil" className="size-4.5" />
          </button>
          <button
            className={`${iconButtonStyles} hover:bg-surface hover:text-miss`}
            aria-label={`Sil: ${card.front}`}
            title="Sil"
            onClick={onDelete}
          >
            <Icon name="trash" className="size-4.5" />
          </button>
        </div>
      </div>
    </li>
  );
}
