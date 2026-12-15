/**
 * Lo que se estaba viendo en la categoría (con su subcategoría y lugar elegidos),
 * para poder deslizar de una flashcard a la siguiente en el mismo orden.
 */
let browse: { categoryId: string; ids: string[] } | null = null;

export function setBrowse(categoryId: string, ids: string[]) {
  browse = { categoryId, ids };
}

export function browseList(categoryId: string): string[] | null {
  return browse && browse.categoryId === categoryId ? browse.ids : null;
}

/** La lista de la que viene esta tarjeta, si se abrió desde una categoría. */
export function browseOrigin(itemId: string): string | null {
  return browse && browse.ids.includes(itemId) ? browse.categoryId : null;
}

/**
 * Al ordenar desde "Por ordenar" y pasar a la siguiente, el panel de ordenar
 * se abre solo en la siguiente tarjeta.
 */
let sorting = false;
export function keepSorting(on: boolean) {
  sorting = on;
}
export function takeSorting(): boolean {
  const on = sorting;
  sorting = false;
  return on;
}

/** Hacia dónde se pasó de tarjeta, para que la nueva entre por ese lado. */
let slide: "izq" | "der" | null = null;
export function setSlide(s: "izq" | "der" | null) {
  slide = s;
}
export function takeSlide(): "izq" | "der" | null {
  const s = slide;
  slide = null;
  return s;
}

export type StatusFilter = "todos" | "pendiente" | "hecho";
export type SortBy = "recientes" | "antiguos" | "az";

/**
 * Los filtros de cada categoría (subcategoría, lugar, estado, orden y si se ve en
 * lista o en mapa), para que al volver de una tarjeta sigas en la misma lista.
 */
export type ListFilters = { sub: string | null; place: string[]; status: StatusFilter; sort: SortBy; mode: "lista" | "mapa" };
const filters = new Map<string, ListFilters>();

export const NO_FILTERS: ListFilters = { sub: null, place: [], status: "todos", sort: "recientes", mode: "lista" };

export function getFilters(categoryId: string): ListFilters {
  return filters.get(categoryId) ?? NO_FILTERS;
}

export function saveFilters(categoryId: string, patch: Partial<ListFilters>) {
  filters.set(categoryId, { ...getFilters(categoryId), ...patch });
}
