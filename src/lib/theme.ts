import { useSyncExternalStore } from "react";

/**
 * App background colors. Cards stay light; each user can pick a background theme in Settings.
 */
export const FONDOS: { name: string; color: string }[] = [
  { name: "Burgundy", color: "#2a0a14" },
  { name: "Wine", color: "#3a0e1c" },
  { name: "Plum", color: "#241021" },
  { name: "Forest", color: "#0b221c" },
  { name: "Midnight", color: "#0d1326" },
  { name: "Espresso", color: "#21140e" },
  { name: "Charcoal", color: "#141315" },
  { name: "Sand", color: "#e9e0d4" },
];

const KEY = "guardados.fondo.v1";
export const FONDO_INICIAL = FONDOS[0].color;

function read(): string {
  try {
    const v = localStorage.getItem(KEY);
    return v && /^#[0-9a-f]{6}$/i.test(v) ? v : FONDO_INICIAL;
  } catch {
    return FONDO_INICIAL;
  }
}

let fondo = read();
const listeners = new Set<() => void>();

export function isLight(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.35;
}

export function applyFondo(hex = fondo) {
  const light = isLight(hex);
  const s = document.documentElement.style;
  s.setProperty("--bg", hex);
  s.setProperty("--ink", light ? "#2a1a1e" : "#f6ece3");
  s.setProperty("--muted", light ? "#6f5f60" : "rgba(246, 236, 227, 0.66)");
  s.setProperty("--line", light ? "rgba(42, 26, 30, 0.14)" : "rgba(246, 236, 227, 0.16)");
  s.setProperty("--chip", light ? "rgba(42, 26, 30, 0.07)" : "rgba(246, 236, 227, 0.1)");
  s.setProperty("--accent", light ? "#7a2334" : "#cfae7a");
  let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (!meta) {
    meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);
  }
  meta.content = hex;
}

export function setFondo(hex: string) {
  fondo = hex.toLowerCase();
  try {
    localStorage.setItem(KEY, fondo);
  } catch {
    // Ignore storage errors in private mode.
  }
  applyFondo(fondo);
  listeners.forEach((l) => l());
}

export function useFondo(): string {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => fondo,
  );
}
