/**
 * Yeni palet eklemek için: buraya bir satır, globals.css'e aynı id ile bir
 * [data-palette] bloğu. Açık ve koyu hali cihazın ayarını izler.
 */
export const PALETTES = [
  { id: "yesil", name: "Yeşil" },
  { id: "siyah-beyaz", name: "Siyah-beyaz" },
] as const;

export type PaletteId = (typeof PALETTES)[number]["id"];

export const DEFAULT_PALETTE: PaletteId = "yesil";

const STORAGE_KEY = "tablet:palette";
const EVENT = "tablet:palette-change";

/** <head> içinde, sayfa çizilmeden çalışır; yoksa önce varsayılan renkler görünürdü. */
export const paletteScript = `(function(){try{var p=localStorage.getItem(${JSON.stringify(
  STORAGE_KEY,
)});if(${JSON.stringify(
  PALETTES.map((palette) => palette.id),
)}.indexOf(p)>=0)document.documentElement.dataset.palette=p}catch(e){}})()`;

export function setPalette(id: PaletteId) {
  document.documentElement.dataset.palette = id;
  try {
    window.localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Kaydedilemezse palet yalnızca bu sayfa açıkken geçerli olur.
  }
  window.dispatchEvent(new Event(EVENT));
}

export function subscribePalette(listener: () => void) {
  window.addEventListener(EVENT, listener);
  return () => window.removeEventListener(EVENT, listener);
}

export function readPalette(): string {
  return document.documentElement.dataset.palette ?? DEFAULT_PALETTE;
}
