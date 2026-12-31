"use client";

import { useSyncExternalStore } from "react";
import { readTheme, setTheme, subscribeTheme, themeScript } from "@/lib/theme";
import { Icon } from "./icons";
import { iconButtonStyles } from "./ui";

/** Yalnızca sunucudan gelen HTML'de çalışır; React'in tekrar çizmesinde etkisizdir. */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: themeScript }}
    />
  );
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  return (
    <button
      type="button"
      role="switch"
      aria-checked={theme === "dark"}
      aria-label="Koyu tema"
      title="Açık / koyu tema"
      onClick={() => setTheme(readTheme() === "dark" ? "light" : "dark")}
      className={`${iconButtonStyles} border border-line bg-surface hover:border-accent ${className}`}
    >
      {/* Simge CSS ile seçilir; böylece ilk çizimde de doğrudur. */}
      <Icon name="moon" className="size-5 dark:hidden" />
      <Icon name="sun" className="hidden size-5 dark:block" />
    </button>
  );
}
