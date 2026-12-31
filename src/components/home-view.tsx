"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { addGroup, newId, type Data } from "@/lib/cards";
import { APP_NAME } from "@/lib/site";
import { Backup } from "./backup";
import { StoreGate } from "./store-gate";
import { buttonStyles, inputStyles, useSave } from "./ui";

export function HomeView() {
  return <StoreGate>{(data) => <Home data={data} />}</StoreGate>;
}

function Home({ data }: { data: Data }) {
  const router = useRouter();
  const { save, saveError } = useSave();
  const [name, setName] = useState("");

  function onCreate(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    const id = newId();
    if (save((d) => addGroup(d, { id, name: trimmed, cards: [] }))) {
      router.push(`/grup?id=${id}`);
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 px-5 py-10 sm:py-14">
      <header>
        <h1 className="font-display text-4xl font-bold tracking-tight sm:text-5xl">
          {APP_NAME}
        </h1>
        <p className="mt-2 text-lg text-muted">
          Önüne bak, arkasını tahmin et, ezberleyene kadar tekrarla.
        </p>
      </header>

      <section aria-label="Gruplar">
        {data.groups.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-line p-8 text-muted">
            Henüz grubun yok. Aşağıya bir ad yazıp ilk grubunu oluştur.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {data.groups.map((group) => (
              <li
                key={group.id}
                className="ruled flex min-h-48 flex-col justify-between rounded-2xl border border-line pt-6 pr-5 pb-5 pl-14 [--rule-y:-0.75rem]"
              >
                <div className="min-w-0">
                  <h2 className="font-display text-2xl leading-8 font-semibold break-words">
                    <Link href={`/grup?id=${group.id}`} className="hover:text-accent">
                      {group.name}
                    </Link>
                  </h2>
                  <p className="leading-8 text-muted">{group.cards.length} kart</p>
                </div>
                <div className="mt-6 flex flex-wrap gap-2">
                  {group.cards.length > 0 && (
                    <Link href={`/oyna?id=${group.id}`} className={buttonStyles.primary}>
                      Oynat
                    </Link>
                  )}
                  <Link href={`/grup?id=${group.id}`} className={buttonStyles.secondary}>
                    {group.cards.length > 0 ? "Kartları gör" : "Kart ekle"}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="font-display text-xl font-semibold">
          <label htmlFor="group-name">Yeni grup</label>
        </h2>
        <form onSubmit={onCreate} className="mt-3 flex max-w-xl flex-col gap-3 sm:flex-row">
          <input
            id="group-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Örneğin: Tarih, 3. ünite"
            autoComplete="off"
            required
            className={inputStyles}
          />
          <button className={`${buttonStyles.primary} shrink-0`}>Grup oluştur</button>
        </form>
        <div className="mt-3 empty:hidden">{saveError}</div>
      </section>

      <Backup data={data} />
    </main>
  );
}
