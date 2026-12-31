import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";
import { iconButtonStyles } from "./ui";

/** Grubun renginde şerit: solda geri, ortada ad, sağda sayfaya özel içerik. */
export function GroupBand({
  tone,
  title,
  backHref,
  backLabel,
  heading = false,
  children,
}: {
  tone: number;
  title: string;
  backHref: string;
  backLabel: string;
  heading?: boolean;
  children?: ReactNode;
}) {
  const Title = heading ? "h1" : "p";
  return (
    <div data-tone={tone} className="bg-tone">
      <div className="page-width grid min-h-13 grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-3 py-1.5">
        <Link
          href={backHref}
          aria-label={backLabel}
          className={`${iconButtonStyles} bg-surface hover:bg-accent hover:text-on-accent`}
        >
          <Icon name="chevronLeft" />
        </Link>
        <Title className="truncate text-center font-semibold">{title}</Title>
        <div className="flex items-center justify-end gap-1">{children}</div>
      </div>
    </div>
  );
}
