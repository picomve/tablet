"use client";

import { useState } from "react";

export type Column = {
  key: number;
  /** Alttaki kısa etiket: "28 Ara". */
  tick: string;
  /** Üstteki okuma satırı: "28 Aralık Pazartesi". */
  title: string;
  value: string;
  detail?: string;
  /** Alttan üste. Toplamları sütunun yüksekliğidir. */
  parts: { className: string; value: number }[];
};

/**
 * Sütun grafik. Üzerine gelinen ya da dokunulan sütunun sayıları üstteki satırda
 * okunur; ekran okuyucu ve klavye için aynı sayılar çağıranın tablosundadır.
 */
export function ColumnChart({
  columns,
  max,
  axis,
  tickEvery,
  label,
}: {
  columns: Column[];
  max: number;
  /** Yukarıdan aşağıya üç etiket: en çok, yarısı, sıfır. */
  axis: [string, string, string];
  /** Kaç sütunda bir etiket yazılacağı; dar ekranda bunun iki katı. */
  tickEvery: number;
  label: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const isEmpty = (column: Column) => column.parts.every(({ value }) => value === 0);
  const latest = columns.findLastIndex((column) => !isEmpty(column));
  const active = hovered ?? (latest < 0 ? columns.length - 1 : latest);
  const { title, value, detail } = columns[active];
  const last = columns.length - 1;

  return (
    <div role="img" aria-label={label}>
      <p className="flex min-h-12 flex-wrap items-baseline gap-x-2 sm:min-h-7">
        <strong className="text-lg font-semibold">{value}</strong>
        <span className="text-sm text-muted">
          {title}
          {detail && ` · ${detail}`}
        </span>
      </p>
      <div className="mt-3 grid grid-cols-[auto_1fr] gap-x-2 text-xs text-muted tabular-nums">
        <div className="-my-2 flex flex-col justify-between text-right">
          {axis.map((text) => (
            <span key={text}>{text}</span>
          ))}
        </div>
        <div className="relative h-44" onPointerLeave={() => setHovered(null)}>
          <div className="absolute inset-0 flex flex-col justify-between" aria-hidden>
            {axis.map((text) => (
              <div key={text} className="h-px bg-line" />
            ))}
          </div>
          <div className="absolute inset-0 flex">
            {columns.map((column, index) => {
              const parts = column.parts.filter((part) => part.value > 0);
              const total = parts.reduce((sum, part) => sum + part.value, 0);
              return (
                <div
                  key={column.key}
                  data-column
                  onPointerEnter={() => setHovered(index)}
                  onPointerDown={() => setHovered(index)}
                  className={`flex min-w-0 flex-1 items-end justify-center rounded-t px-px ${
                    index === hovered ? "bg-ink/8" : ""
                  }`}
                >
                  <div
                    className="flex w-full max-w-6 flex-col-reverse gap-0.5"
                    style={{ height: `${(total / max) * 100}%` }}
                  >
                    {parts.map((part) => (
                      <div
                        key={part.className}
                        className={`min-h-0.5 basis-0 last:rounded-t ${part.className}`}
                        style={{ flexGrow: part.value }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="col-start-2 mt-1.5 flex">
          {columns.map((column, index) => (
            <span key={column.key} className="flex min-w-0 flex-1 justify-center">
              {/* Sondan geriye sayılır: şu anki zamanın etiketi hep görünür. */}
              {(last - index) % tickEvery === 0 && (
                <span
                  className={`whitespace-nowrap ${
                    (last - index) % (tickEvery * 2) === 0 ? "" : "max-sm:hidden"
                  }`}
                >
                  {column.tick}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
