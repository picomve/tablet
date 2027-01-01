"use client";

import {
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  addCard,
  addGroup,
  newId,
  groupLang,
  updateCard,
  updateGroup,
  type Card,
  type Group,
} from "@/lib/cards";
import { LANGUAGES } from "@/lib/speech";
import { Icon } from "./icons";
import { buttonStyles, fieldStyles, Modal, useSave } from "./ui";

const labelStyles = "grid gap-1.5 text-sm font-semibold";

function Select({
  value,
  onChange,
  autoFocus = false,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  autoFocus?: boolean;
  children: ReactNode;
}) {
  return (
    <span className="relative">
      <select
        data-autofocus={autoFocus || undefined}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`${fieldStyles} appearance-none truncate pr-10 font-normal`}
      >
        {children}
      </select>
      <Icon
        name="chevronDown"
        className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
      />
    </span>
  );
}

/** group verilirse düzenler, verilmezse yeni grup oluşturur. */
export function GroupDialog({
  group,
  onClose,
  onCreated,
}: {
  group?: Group;
  onClose: () => void;
  onCreated?: (id: string) => void;
}) {
  const { save, saveError } = useSave();
  const [name, setName] = useState(group?.name ?? "");
  const [lang, setLang] = useState((group && groupLang(group)) ?? "");
  const trimmed = name.trim();

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!trimmed) return;
    const id = group?.id ?? newId();
    const ok = save((data) =>
      group
        ? updateGroup(data, id, { name: trimmed, lang })
        : addGroup(data, { id, name: trimmed, lang, cards: [] }),
    );
    if (!ok) return;
    onClose();
    if (!group) onCreated?.(id);
  }

  return (
    <Modal
      title={group ? "Grubu düzenle" : "Yeni grup"}
      description={group ? undefined : "Kartlarını toplayacağın konuya bir ad ver."}
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="mt-5 grid gap-4">
        <label className={labelStyles}>
          Grup adı
          <input
            data-autofocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Örneğin: Coğrafya"
            autoComplete="off"
            className={`${fieldStyles} font-normal`}
          />
        </label>
        <label className={labelStyles}>
          Seslendirme
          <Select value={lang} onChange={setLang}>
            <option value="">Kapalı</option>
            {LANGUAGES.map(({ code, name }) => (
              <option key={code} value={code}>
                {name}
              </option>
            ))}
          </Select>
          <span className="font-normal text-muted">Ön yüzler bu dilde okunur.</span>
        </label>
        {saveError}
        <div className="mt-2 flex justify-end gap-2">
          <button type="button" className={buttonStyles.secondary} onClick={onClose}>
            Vazgeç
          </button>
          <button className={buttonStyles.primary} disabled={!trimmed}>
            {group ? "Kaydet" : "Oluştur"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

/**
 * card verilirse düzenler ve kapanır. Yeni kartta pencere açık kalır, böylece
 * kartlar arka arkaya eklenebilir.
 */
export function CardDialog({
  groups,
  groupId,
  card,
  onClose,
}: {
  groups: Group[];
  groupId?: string;
  card?: Card;
  onClose: () => void;
}) {
  const { save, saveError } = useSave();
  const [selected, setSelected] = useState(
    groupId ?? (groups.length === 1 ? groups[0].id : ""),
  );
  const [newGroupName, setNewGroupName] = useState("");
  const [front, setFront] = useState(card?.front ?? "");
  const [back, setBack] = useState(card?.back ?? "");
  const [added, setAdded] = useState<string | null>(null);
  const frontField = useRef<HTMLTextAreaElement>(null);
  const backField = useRef<HTMLTextAreaElement>(null);

  // Hiç grup yoksa grup da bu pencerede, kartla birlikte oluşturulur.
  const noGroups = groups.length === 0;
  const hasGroup = noGroups ? newGroupName.trim() !== "" : selected !== "";
  const complete = hasGroup && front.trim() !== "" && back.trim() !== "";

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (!complete) return;
    const next = { id: card?.id ?? newId(), front: front.trim(), back: back.trim() };

    if (card) {
      if (save((data) => updateCard(data, selected, next))) onClose();
      return;
    }

    const createdId = newId();
    const ok = save((data) =>
      noGroups
        ? addGroup(data, { id: createdId, name: newGroupName.trim(), cards: [next] })
        : addCard(data, selected, next),
    );
    if (!ok) return;
    if (noGroups) setSelected(createdId);
    setAdded(next.front);
    setFront("");
    setBack("");
    frontField.current?.focus();
  }

  /** Enter sıradaki adıma geçer, Shift+Enter alt satıra iner. */
  function onEnter(event: KeyboardEvent<HTMLTextAreaElement>, action: () => void) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    action();
  }

  return (
    <Modal
      title={card ? "Kartı düzenle" : "Yeni kart"}
      description={
        card
          ? undefined
          : noGroups
            ? "Kartın iki yüzünü yaz ve ilk grubuna bir ad ver."
            : "Kartın iki yüzünü yaz ve bir grup seç."
      }
      onClose={onClose}
    >
      <form onSubmit={onSubmit} className="mt-5 grid gap-4">
        {!card && (
          <label className={labelStyles}>
            Grup
            {noGroups ? (
              <input
                data-autofocus
                value={newGroupName}
                onChange={(event) => setNewGroupName(event.target.value)}
                placeholder="Yeni grubun adı"
                autoComplete="off"
                className={`${fieldStyles} font-normal`}
              />
            ) : (
              <Select value={selected} onChange={setSelected} autoFocus={!selected}>
                <option value="" disabled>
                  Grup seç
                </option>
                {groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.name}
                  </option>
                ))}
              </Select>
            )}
          </label>
        )}
        <label className={labelStyles}>
          önü
          <textarea
            ref={frontField}
            data-autofocus={selected ? true : undefined}
            rows={2}
            value={front}
            onChange={(event) => setFront(event.target.value)}
            onKeyDown={(event) => onEnter(event, () => backField.current?.focus())}
            enterKeyHint="next"
            placeholder="Soru veya kavram"
            className={`${fieldStyles} font-normal`}
          />
        </label>
        <label className={labelStyles}>
          arkası
          <textarea
            ref={backField}
            rows={2}
            value={back}
            onChange={(event) => setBack(event.target.value)}
            onKeyDown={(event) => {
              const form = event.currentTarget.form;
              onEnter(event, () => form?.requestSubmit());
            }}
            enterKeyHint="done"
            placeholder="Yanıt veya açıklama"
            className={`${fieldStyles} font-normal`}
          />
        </label>
        {saveError}
        <div className="mt-2 flex items-center justify-end gap-2">
          <p role="status" className="mr-auto min-w-0 truncate text-sm text-muted">
            {added && `“${added}” eklendi`}
          </p>
          <button type="button" className={buttonStyles.secondary} onClick={onClose}>
            {added ? "Bitti" : "Vazgeç"}
          </button>
          <button className={buttonStyles.primary} disabled={!complete}>
            {card ? "Kaydet" : "Oluştur"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
