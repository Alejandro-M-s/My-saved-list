/**
 * Cómo estaba cada mapa (encuadre y subcategoría) para dejarlo igual al volver de una
 * tarjeta. Cada mapa tiene su clave: "mapa" el general, "c:<categoría>" los de categoría.
 * Vive en memoria: dura lo que dure la visita.
 */
export type MapView = { lat: number; lng: number; zoom: number; sub: string | null };

const views = new Map<string, MapView>();
/** Tarjeta abierta desde un mapa, para que su «volver» lleve al mapa. */
let fromMap: string | null = null;

export function saveMapView(key: string, v: MapView) {
  views.set(key, v);
}

export function mapView(key: string): MapView | null {
  return views.get(key) ?? null;
}

export function openedFromMap(id: string | null) {
  fromMap = id;
}

export function cameFromMap(id: string): boolean {
  return fromMap === id;
}
