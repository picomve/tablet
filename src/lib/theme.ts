export type Theme = "light" | "dark";

const STORAGE_KEY = "tablet:theme";
const EVENT = "tablet:theme-change";
/** Uygulama penceresinin başlık çubuğu; üst barın rengiyle (--surface) aynı. */
export const BROWSER_COLORS: Record<Theme, string> = { light: "#fffefb", dark: "#1b2521" };
const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Sayfa çizilmeden çalışır; yoksa koyu temada önce açık renkler görünürdü.
 * Kullanıcı henüz seçim yapmadıysa cihazın ayarı geçerlidir.
 */
export const themeScript = `(function(){var t;try{t=localStorage.getItem("${STORAGE_KEY}")}catch(e){}if(t!=="light"&&t!=="dark")t=matchMedia("${DARK_QUERY}").matches?"dark":"light";document.documentElement.dataset.theme=t})()`;

function savedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
}

/** Seçilen tema cihazınkinden farklıysa başlık çubuğu da ona uysun. */
export function paintBrowser() {
  for (const tag of document.querySelectorAll('meta[name="theme-color"]')) {
    tag.setAttribute("content", BROWSER_COLORS[readTheme()]);
  }
}

function apply(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  paintBrowser();
  window.dispatchEvent(new Event(EVENT));
}

export function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export function setTheme(theme: Theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // Kaydedilemezse tema yalnızca bu sayfa açıkken geçerli olur.
  }
  apply(theme);
}

/** Düğmeyi, diğer sekmeleri ve seçim yapılmadıysa cihazın ayarını izler. */
export function subscribeTheme(listener: () => void): () => void {
  const device = window.matchMedia(DARK_QUERY);
  const sync = () => apply(savedTheme() ?? (device.matches ? "dark" : "light"));
  window.addEventListener(EVENT, listener);
  window.addEventListener("storage", sync);
  device.addEventListener("change", sync);
  return () => {
    window.removeEventListener(EVENT, listener);
    window.removeEventListener("storage", sync);
    device.removeEventListener("change", sync);
  };
}
