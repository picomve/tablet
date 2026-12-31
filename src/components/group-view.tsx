"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  addCard,
  deleteCard,
  deleteGroup,
  newId,
  renameGroup,
  updateCard,
  type Card,
  type Group,
} from "@/lib/cards";
import { StoreGate } from "./store-gate";
import { buttonStyles, ChoiceDialog, inputStyles, useSave } from "./ui";

export function GroupMissing() {
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-16">
      <h1 className="font-display text-3xl font-bold">Bu grup bulunamadı</h1>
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
    if (save((d) => deleteGroup(d, id))) {
      setLeaving(true);
      router.replace("/");
    }
  }

  return (
    <StoreGate>
      {(data) => {
        const group = data.groups.find((g) => g.id === id);
        if (group) {
          return (
            <GroupScreen key={group.id} group={group} onDelete={onDelete} deleteError={saveError} />
          );
        }
        return leaving ? null : <GroupMissing />;
      }}
    </StoreGate>
  );
}

function GroupScreen({
  group,
  onDelete,
  deleteError,
}: {
  group: Group;
  onDelete: () => void;
  deleteError: React.ReactNode;
}) {
  const { save, saveError } = useSave();
  const [renaming, setRenaming] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cardToDelete, setCardToDelete] = useState<Card | null>(null);
  const hasCards = group.cards.length > 0;

  function onRename(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = String(new FormData(event.currentTarget).get("name")).trim();
    if (name && save((d) => renameGroup(d, group.id, name))) setRenaming(false);
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-8 px-5 py-8 sm:py-10">
      <header className="flex flex-col gap-5">
        <Link href="/" className="self-start text-muted hover:text-ink">
          ← Gruplar
        </Link>
        {renaming ? (
          <form onSubmit={onRename} className="flex flex-col gap-3 sm:flex-row">
            <input
              name="name"
              aria-label="Grup adı"
              defaultValue={group.name}
              autoComplete="off"
              autoFocus
              required
              className={inputStyles}
            />
            <div className="flex gap-2">
              <button className={buttonStyles.primary}>Kaydet</button>
              <button
                type="button"
                className={buttonStyles.quiet}
                onClick={() => setRenaming(false)}
              >
                Vazgeç
              </button>
            </div>
          </form>
        ) : (
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight break-words sm:text-4xl">
              {group.name}
            </h1>
            <p className="mt-1 text-muted">{group.cards.length} kart</p>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {hasCards && (
            <>
              <Link href={`/oyna?id=${group.id}`} className={buttonStyles.primary}>
                Oynat
              </Link>
              <Link
                href={`/oyna?id=${group.id}&karistir=1`}
                className={buttonStyles.secondary}
              >
                Karıştırarak oynat
              </Link>
            </>
          )}
          {!renaming && (
            <button className={buttonStyles.quiet} onClick={() => setRenaming(true)}>
              Adını değiştir
            </button>
          )}
          <button className={buttonStyles.danger} onClick={() => setConfirming(true)}>
            Grubu sil
          </button>
        </div>
        {saveError ?? deleteError}
      </header>

      <AddCard group={group} />

      <section aria-label="Kartlar">
        {!hasCards ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-muted">
            Bu grupta henüz kart yok. Yukarıdan ilk kartını ekle.
          </p>
        ) : (
          <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
            {group.cards.map((card) => (
              <li key={card.id} className="px-4 py-2 sm:px-5">
                {editingId === card.id ? (
                  <EditCard
                    card={card}
                    onCancel={() => setEditingId(null)}
                    onSave={(next) => {
                      if (save((d) => updateCard(d, group.id, next))) setEditingId(null);
                    }}
                  />
                ) : (
                  <div className="flex items-center gap-2">
                    <div className="grid min-w-0 flex-1 gap-x-6 sm:grid-cols-2">
                      <p className="font-semibold break-words">{card.front}</p>
                      <p className="break-words text-muted">{card.back}</p>
                    </div>
                    <div className="flex shrink-0">
                      <button
                        className={`${buttonStyles.quiet} px-3!`}
                        aria-label={`Düzenle: ${card.front}`}
                        onClick={() => setEditingId(card.id)}
                      >
                        Düzenle
                      </button>
                      <button
                        className={`${buttonStyles.danger} px-3!`}
                        aria-label={`Sil: ${card.front}`}
                        onClick={() => setCardToDelete(card)}
                      >
                        Sil
                      </button>
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {confirming && (
        <ChoiceDialog
          title={`“${group.name}” silinsin mi?`}
          choices={[{ value: "delete", label: "Grubu sil", tone: "danger" }]}
          onChoose={(choice) => {
            setConfirming(false);
            if (choice) onDelete();
          }}
        >
          <p>İçindeki {group.cards.length} kart da silinir. Bu işlem geri alınamaz.</p>
        </ChoiceDialog>
      )}
      {cardToDelete && (
        <ChoiceDialog
          title={`“${cardToDelete.front}” silinsin mi?`}
          choices={[{ value: "delete", label: "Kartı sil", tone: "danger" }]}
          onChoose={(choice) => {
            setCardToDelete(null);
            if (choice) save((d) => deleteCard(d, group.id, cardToDelete.id));
          }}
        >
          <p>Bu işlem geri alınamaz.</p>
        </ChoiceDialog>
      )}
    </main>
  );
}

function AddCard({ group }: { group: Group }) {
  const { save, saveError } = useSave();
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [added, setAdded] = useState<string | null>(null);
  const frontInput = useRef<HTMLInputElement>(null);
  const backInput = useRef<HTMLInputElement>(null);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const card = { id: newId(), front: front.trim(), back: back.trim() };
    // Enter eksik olan alana götürür; ikisi de doluysa kartı ekler.
    if (!card.front) return frontInput.current?.focus();
    if (!card.back) return backInput.current?.focus();
    if (!save((d) => addCard(d, group.id, card))) return;
    setAdded(card.front);
    setFront("");
    setBack("");
    frontInput.current?.focus();
  }

  return (
    <section>
      <h2 className="font-display text-xl font-semibold">Kart ekle</h2>
      <form
        onSubmit={onSubmit}
        className="mt-3 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <label className="grid gap-1 text-sm text-muted">
          Ön yüz
          <input
            ref={frontInput}
            value={front}
            onChange={(event) => setFront(event.target.value)}
            autoComplete="off"
            enterKeyHint="next"
            className={`${inputStyles} text-base`}
          />
        </label>
        <label className="grid gap-1 text-sm text-muted">
          Arka yüz
          <input
            ref={backInput}
            value={back}
            onChange={(event) => setBack(event.target.value)}
            autoComplete="off"
            enterKeyHint="done"
            className={`${inputStyles} text-base`}
          />
        </label>
        <button className={buttonStyles.primary}>Kart ekle</button>
      </form>
      <p role="status" className="mt-2 min-h-6 break-words text-muted">
        {added && `“${added}” eklendi.`}
      </p>
      {saveError}
    </section>
  );
}

function EditCard({
  card,
  onSave,
  onCancel,
}: {
  card: Card;
  onSave: (card: Card) => void;
  onCancel: () => void;
}) {
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const front = String(form.get("front")).trim();
    const back = String(form.get("back")).trim();
    if (front && back) onSave({ ...card, front, back });
  }

  return (
    <form
      onSubmit={onSubmit}
      onKeyDown={(event) => event.key === "Escape" && onCancel()}
      className="grid gap-2 py-2 sm:grid-cols-[1fr_1fr_auto]"
    >
      <input
        name="front"
        aria-label="Ön yüz"
        defaultValue={card.front}
        autoComplete="off"
        autoFocus
        required
        className={inputStyles}
      />
      <input
        name="back"
        aria-label="Arka yüz"
        defaultValue={card.back}
        autoComplete="off"
        required
        className={inputStyles}
      />
      <div className="flex gap-1">
        <button className={buttonStyles.primary}>Kaydet</button>
        <button type="button" className={buttonStyles.quiet} onClick={onCancel}>
          Vazgeç
        </button>
      </div>
    </form>
  );
}
