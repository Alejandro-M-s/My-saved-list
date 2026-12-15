import type { Item, Pick } from "../data/types";

/** Solo enlaces web normales: evita esquemas peligrosos como javascript:. */
export function safeLink(v: string | undefined): string | undefined {
  const s = v?.trim();
  if (!s) return undefined;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(s) ? s : `https://${s}`;
  try {
    const u = new URL(withScheme);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : undefined;
  } catch {
    return undefined;
  }
}

/** "Mercedes-Benz 380 SL (R107)": marca y modelo sin repetir la marca si el modelo ya la lleva. */
export function productName(d: Item["details"]): string {
  const brand = d.brand?.trim() ?? "";
  const model = d.model?.trim() ?? "";
  if (!model) return brand;
  if (!brand || model.toLowerCase().startsWith(brand.toLowerCase())) return model;
  return `${brand} ${model}`;
}

/** Búsqueda en Google Shopping para cuando no hay página del producto. */
export function searchLink(q: string): string {
  return `https://www.google.com/search?tbm=shop&q=${encodeURIComponent(q.trim())}`;
}

/** Dónde ver o comprar algo: su enlace si lo tiene; si no, una búsqueda con lo más concreto que haya. */
export function whereToBuy(item: Pick | { title: string; details: Item["details"] }): { href: string; search: boolean } {
  if ("details" in item) {
    const link = safeLink(item.details.link);
    if (link) return { href: link, search: false };
    // Con modelo exacto se busca eso; si no, el título dice más que solo la marca.
    const q = item.details.model ? productName(item.details) : item.title;
    return { href: searchLink([q, item.details.year].filter(Boolean).join(" ")), search: true };
  }
  const link = safeLink(item.link);
  return link ? { href: link, search: false } : { href: searchLink(item.name), search: true };
}
