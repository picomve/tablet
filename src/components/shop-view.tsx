"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { addShopGroup, bySubject, loadShop, loadShopGroup, type ShopItem } from "@/lib/shop";
import { Icon } from "./icons";
import { StoreGate } from "./store-gate";
import { buttonStyles, toneOf, useSave } from "./ui";

export function ShopView() {
  return (
    <StoreGate>
      {(data) => <Shop owned={new Set(data.groups.map((group) => group.id))} />}
    </StoreGate>
  );
}

function Shop({ owned }: { owned: Set<string> }) {
  const [items, setItems] = useState<ShopItem[] | "loading" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadShop().then(
      (loaded) => active && setItems(loaded),
      () => active && setItems("failed"),
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  function retry() {
    setItems("loading");
    setAttempt(attempt + 1);
  }

  return (
    <main className="page-width flex-1 pt-9 pb-14">
      <h1 className="text-4xl tracking-tight sm:text-[3.25rem] sm:leading-tight">Mağaza</h1>
      <p className="mt-2 text-muted">
        Hazır gruplar. Eklediğin grup kitaplığına iner; kartlarını dilediğin gibi
        değiştirebilirsin.
      </p>
      {items === "loading" && <p className="mt-8 text-muted">Yükleniyor…</p>}
      {items === "failed" && (
        <div role="alert" className="mt-8 rounded-xl border border-dashed border-line p-8">
          <p className="text-muted">Mağaza açılamadı. İnternet bağlantını kontrol et.</p>
          <button className={`${buttonStyles.secondary} mt-4`} onClick={retry}>
            Yeniden dene
          </button>
        </div>
      )}
      {Array.isArray(items) &&
        bySubject(items).map(([subject, group], index) => (
          <section key={subject} className="mt-8">
            <h2 className="text-2xl font-semibold tracking-tight">{subject}</h2>
            <ul className="mt-3 grid gap-4 sm:grid-cols-2">
              {group.map((item) => (
                <ShopCard
                  key={item.id}
                  item={item}
                  tone={toneOf(index)}
                  owned={owned.has(item.id)}
                />
              ))}
            </ul>
          </section>
        ))}
    </main>
  );
}

function ShopCard({ item, tone, owned }: { item: ShopItem; tone: number; owned: boolean }) {
  const { save, saveError } = useSave();
  const [status, setStatus] = useState<"idle" | "loading" | "failed">("idle");

  async function add() {
    setStatus("loading");
    try {
      const group = await loadShopGroup(item.id);
      save((data) => addShopGroup(data, group));
      setStatus("idle");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <li data-tone={tone} className="flex flex-col rounded-xl bg-tone p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-lg font-semibold tracking-tight">{item.name}</h3>
        <p className="shrink-0 text-sm text-muted">{item.count} kart</p>
      </div>
      <p className="mt-1 text-sm text-muted">{item.description}</p>
      <p className="mt-3 mb-4 text-sm">{item.sample.join(", ")}…</p>
      <div className="mt-auto flex min-h-10 flex-wrap items-center justify-between gap-2">
        {owned ? (
          <>
            <p role="status" className="flex items-center gap-1.5 text-sm font-semibold text-know">
              <Icon name="check" className="size-4" /> Kitaplığında
            </p>
            <Link href={`/grup?id=${item.id}`} className={buttonStyles.secondary}>
              Aç <Icon name="arrowRight" className="size-4" />
            </Link>
          </>
        ) : (
          <button
            className={buttonStyles.primary}
            aria-label={`Ekle: ${item.name}`}
            disabled={status === "loading"}
            onClick={() => void add()}
          >
            <Icon name="plus" className="size-4" /> {status === "loading" ? "Ekleniyor…" : "Ekle"}
          </button>
        )}
      </div>
      {status === "failed" && (
        <p role="alert" className="mt-3 text-sm text-miss">
          Eklenemedi. İnternet bağlantını kontrol edip yeniden dene.
        </p>
      )}
      {saveError}
    </li>
  );
}
