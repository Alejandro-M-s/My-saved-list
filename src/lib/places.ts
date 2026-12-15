import { DEFAULT_CATEGORIES } from "../data/taxonomy";
import type { Category, Item } from "../data/types";

/** Items cuyo lugar empieza por `prefix` (["España", "Madrid"] incluye Madrid › Chamberí). */
export function filterByPlace(items: Item[], prefix: string[]): Item[] {
  if (prefix.length === 0) return items;
  return items.filter((it) => {
    const path = it.place?.path ?? [];
    return prefix.every((p, i) => path[i] === p);
  });
}

/**
 * Siguiente nivel de lugares bajo `prefix`, con cuántos items hay en cada uno.
 * Ordenado de más a menos items.
 */
export function nextPlaceLevel(items: Item[], prefix: string[]): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const it of filterByPlace(items, prefix)) {
    const next = it.place?.path[prefix.length];
    if (next) counts.set(next, (counts.get(next) ?? 0) + 1);
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "en"));
}

/** Texto corto para una tarjeta: los dos últimos niveles ("Madrid · Chamberí"). */
export function shortPlace(item: Item): string {
  const p = item.place?.path ?? [];
  return p.slice(-2).filter((x, i, a) => a.indexOf(x) === i).join(" · ");
}

const GOOGLE_MAPS = /^https?:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)/i;

export const isGoogleMaps = (url: string) => GOOGLE_MAPS.test(url);

/**
 * Enlace a la ficha del sitio en Google Maps. Si la tarjeta viene de Google Maps se usa
 * ese mismo enlace; si no, se busca por nombre y dirección (abre la ficha del local,
 * no solo un punto), y si no hay dirección, por coordenadas.
 */
export function mapsLink(item: Item): string | null {
  if (isGoogleMaps(item.url)) return item.url;
  const p = item.place;
  if (!p) return null;
  const where = p.address || p.path.slice(-2).filter((x, i, a) => a.indexOf(x) === i).join(", ");
  if (where) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${item.title}, ${where}`)}`;
  if (p.lat != null && p.lng != null) return `https://www.google.com/maps/search/?api=1&query=${p.lat},${p.lng}`;
  return null;
}

/** Cómo llegar desde donde estés. */
export function directionsLink(item: Item): string | null {
  const p = item.place;
  if (!p) return null;
  const dest = p.lat != null && p.lng != null ? `${p.lat},${p.lng}` : p.address ? `${item.title}, ${p.address}` : null;
  return dest ? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(dest)}` : null;
}

export const hasPin = (i: Item) => i.place?.lat != null && i.place?.lng != null;

/** Display styles that come with their own map. */
const MAP_VIEWS = new Set(["restaurantes", "destinos", "retos"]);

const mapIds = (cats: Category[]) => new Set(cats.filter((c) => MAP_VIEWS.has(c.view)).map((c) => c.id));

/** Categories with their own map (always shown on the main map). Kept in sync with the user's categories by the store. */
let withMap = mapIds(DEFAULT_CATEGORIES);

export function setMapCategories(cats: Category[]) {
  withMap = mapIds(cats);
}

export const hasOwnMap = (categoryId: string) => withMap.has(categoryId);

/**
 * Lo que sale en el mapa general: los sitios de las categorías con mapa y,
 * del resto, solo las tarjetas que marcas a mano con "Mostrar en el mapa".
 */
export const onGeneralMap = (i: Item) => hasPin(i) && (hasOwnMap(i.categoryId) || i.details.enMapa === true);
