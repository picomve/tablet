"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { APP_NAME } from "@/lib/site";
import { useStore } from "@/lib/store";
import { CardDialog, GroupDialog } from "./dialogs";
import { Icon } from "./icons";
import { ThemeToggle } from "./theme";
import { buttonStyles } from "./ui";

type OpenDialog = { kind: "group" } | { kind: "card"; groupId?: string };

export function AppHeader() {
  const router = useRouter();
  const state = useStore();
  const [open, setOpen] = useState<OpenDialog | null>(null);
  const groups = state.status === "ready" ? state.data.groups : null;

  function openCardDialog() {
    // Bir grubun içindeyken o grup seçili gelir.
    const id = new URLSearchParams(window.location.search).get("id");
    setOpen({ kind: "card", groupId: groups?.find((g) => g.id === id)?.id });
  }

  return (
    <header className="relative border-b border-line bg-surface">
      <div className="page-width flex h-19 items-center justify-between gap-3">
        {/* Geniş ekranda barın en sol kenarında, dar ekranda logonun solunda. */}
        <ThemeToggle className="xl:absolute xl:left-5" />
        <Link href="/" className="mr-auto flex items-center gap-2.5 rounded-lg">
          <span className="grid size-9.5 place-items-center rounded-lg bg-accent text-on-accent">
            <Icon name="tablet" />
          </span>
          <span className="text-xl font-semibold tracking-tight max-sm:sr-only">
            {APP_NAME}
          </span>
        </Link>
        {(groups || state.status === "loading") && (
          <div className="flex gap-2">
            <button
              className={`${buttonStyles.secondary} max-sm:px-3`}
              onClick={() => setOpen({ kind: "group" })}
            >
              <Icon name="plus" className="size-4 max-sm:hidden" /> Yeni grup
            </button>
            <button className={`${buttonStyles.primary} max-sm:px-3`} onClick={openCardDialog}>
              <Icon name="plus" className="size-4 max-sm:hidden" /> Yeni kart
            </button>
          </div>
        )}
      </div>
      {groups && open?.kind === "group" && (
        <GroupDialog
          onClose={() => setOpen(null)}
          onCreated={(id) => router.push(`/grup?id=${id}`)}
        />
      )}
      {groups && open?.kind === "card" && (
        <CardDialog groups={groups} groupId={open.groupId} onClose={() => setOpen(null)} />
      )}
    </header>
  );
}
