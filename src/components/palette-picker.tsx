"use client";

import { useSyncExternalStore } from "react";
import {
  DEFAULT_PALETTE,
  PALETTES,
  readPalette,
  setPalette,
  subscribePalette,
} from "@/lib/palette";

export function PalettePicker() {
  const current = useSyncExternalStore(
    subscribePalette,
    readPalette,
    () => DEFAULT_PALETTE,
  );
  return (
    <fieldset className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-sm">
      <legend className="float-left font-semibold">Renk paleti</legend>
      <div className="flex flex-wrap gap-2">
        {PALETTES.map(({ id, name }) => (
          <label
            key={id}
            className="inline-flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-surface px-3 font-semibold transition-colors hover:border-accent has-checked:border-accent has-checked:ring-1 has-checked:ring-accent has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
          >
            <input
              type="radio"
              name="palette"
              value={id}
              checked={current === id}
              onChange={() => setPalette(id)}
              className="sr-only"
            />
            {/* Kendi data-palette değeriyle, seçili olmasa da kendi renklerini gösterir. */}
            <span
              data-palette={id}
              aria-hidden
              className="flex size-5 overflow-hidden rounded-full border border-line"
            >
              <span className="flex-1 bg-accent" />
              <span className="flex-1 bg-soft" />
            </span>
            {name}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
