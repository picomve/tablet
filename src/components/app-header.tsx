"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { isText } from "@/lib/recite";
import { APP_NAME } from "@/lib/site";
import { useStore } from "@/lib/store";
import { BackupDialog } from "./backup";
import { CardDialog, GroupDialog } from "./dialogs";
import { Icon } from "./icons";
import { ThemeToggle } from "./theme";
import { buttonStyles } from "./ui";

type OpenDialog = { kind: "group" | "backup" } | { kind: "card"; groupId?: string };

export function AppHeader() {
  const router = useRouter();
  const state = useStore();
  const [open, setOpen] = useState<OpenDialog | null>(null);
  const groups = state.status === "ready" ? state.data.groups : null;

  // Metinlere kart eklenmez; onlar tek parça düzenlenir.
  const cardGroups = groups?.filter((group) => !isText(group)) ?? [];

  function openCardDialog() {
    // Bir grubun içindeyken o grup seçili gelir.
    const id = new URLSearchParams(window.location.search).get("id");
    setOpen({ kind: "card", groupId: cardGroups.find((g) => g.id === id)?.id });
  }

  return (
    <header className="border-b border-line bg-surface">
      <div className="page-width flex h-19 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 rounded-lg max-[350px]:hidden">
          <span className="grid size-9.5 place-items-center rounded-lg bg-accent text-on-accent">
            <Icon name="tablet" />
          </span>
          <span className="text-xl font-semibold tracking-tight max-sm:sr-only">
            {APP_NAME}
          </span>
        </Link>
        <div className="ml-auto flex gap-1.5 sm:gap-2">
          {(groups || state.status === "loading") && (
            <>
              <button
                className={`${buttonStyles.secondary} max-sm:px-2.5`}
                onClick={() => setOpen({ kind: "group" })}
              >
                <Icon name="plus" className="size-4 max-sm:hidden" /> Yeni grup
              </button>
              <button
                className={`${buttonStyles.primary} max-sm:px-2.5`}
                onClick={openCardDialog}
              >
                <Icon name="plus" className="size-4 max-sm:hidden" /> Yeni kart
              </button>
              <button
                className={`${buttonStyles.secondary} max-sm:w-10 max-sm:px-0`}
                title="Eşitleme ve yedek"
                onClick={() => setOpen({ kind: "backup" })}
              >
                <Icon name="sync" className="size-4 max-sm:size-5" />
                <span className="max-sm:sr-only">Eşitle</span>
              </button>
            </>
          )}
          {/* Dar ekranda yer yok; orada ana sayfadaki düğme var. */}
          <Link href="/magaza" className={`${buttonStyles.secondary} max-md:hidden`}>
            <Icon name="store" className="size-4" /> Mağaza
          </Link>
          <ThemeToggle />
        </div>
      </div>
      {state.status === "ready" && open?.kind === "backup" && (
        <BackupDialog data={state.data} onClose={() => setOpen(null)} />
      )}
      {groups && open?.kind === "group" && (
        <GroupDialog
          onClose={() => setOpen(null)}
          onCreated={(id) => router.push(`/grup?id=${id}`)}
        />
      )}
      {groups && open?.kind === "card" && (
        <CardDialog groups={cardGroups} groupId={open.groupId} onClose={() => setOpen(null)} />
      )}
    </header>
  );
}
