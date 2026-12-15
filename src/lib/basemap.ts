import type L from "leaflet";

/**
 * Fondo del mapa al estilo Google Maps: gris claro, calles blancas, agua azul y
 * parques verdes. Sin relieve, sin edificios y sin iconos de comercios o
 * transporte, para que solo destaquen los pines de la app.
 *
 * Parte del estilo "liberty" de OpenFreeMap (gratis y sin clave) y le quita
 * capas. Se carga aparte para que el resto de la app no pague MapLibre.
 */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

const QUITAR = [
  /^natural_earth$/, // relieve sombreado
  /^building/, // edificios y edificios 3D
  /^poi_/, // comercios, metro, bus…
  /^airport$/,
  /^aeroway_/,
  /^road_area_pattern$/,
  /_hatching$/,
  /^tunnel_.*rail/, // líneas de metro bajo tierra
  /one_way_arrow/,
  /shield/,
  /^landuse_(residential|track|pitch|hospital|school)$/,
  /^landcover_(ice|wetland|sand|wood)$/, // manchas de bosque: ensucian a poco zoom
  /^boundary_/,
];

const C = {
  fondo: "#f3f1ed",
  agua: "#aadaff",
  verde: "#c9e8c0",
  calle: "#ffffff",
  borde: "#dedad3",
  principal: "#fde293",
  bordePrincipal: "#f2c94c",
  texto: "#5f6368",
};

type Layer = { id: string; type: string; paint?: Record<string, unknown>; layout?: Record<string, unknown> };
type Style = { layers: Layer[]; sources: Record<string, unknown> };

export function simplify(style: Style): Style {
  const layers = style.layers
    .filter((l) => !QUITAR.some((r) => r.test(l.id)))
    .map((l): Layer => {
      const paint = { ...l.paint };
      const id = l.id;
      if (l.type === "background") paint["background-color"] = C.fondo;
      else if (id === "water") paint["fill-color"] = C.agua;
      else if (l.type === "line" && id.startsWith("waterway")) paint["line-color"] = C.agua;
      else if (id === "park" || id === "landcover_grass" || id === "landuse_cemetery") {
        paint["fill-color"] = C.verde;
        paint["fill-opacity"] = 1;
        paint["fill-outline-color"] = C.verde;
      } else if (id === "park_outline") paint["line-opacity"] = 0;
      else if (l.type === "line" && /motorway|trunk_primary/.test(id)) {
        paint["line-color"] = id.includes("casing") ? C.bordePrincipal : C.principal;
      } else if (l.type === "line" && /casing/.test(id)) paint["line-color"] = C.borde;
      else if (l.type === "line" && /^(road|bridge|tunnel)_(minor|street|link|secondary|service|path)/.test(id)) {
        paint["line-color"] = C.calle;
      } else if (l.type === "symbol" && /^(highway-name|water_name|waterway_line_label)/.test(id)) {
        if (!id.startsWith("water")) paint["text-color"] = C.texto;
      }
      // Nombres en español cuando existen (si no, en el idioma local).
      const layout =
        l.type === "symbol" && l.layout?.["text-field"]
          ? { ...l.layout, "text-field": ["coalesce", ["get", "name:es"], ["get", "name"]] }
          : l.layout;
      return layout ? { ...l, paint, layout } : { ...l, paint };
    });
  const sources = { ...style.sources };
  delete sources.ne2_shaded;
  return { ...style, layers, sources };
}

/** Pone el fondo limpio. Si algo falla (sin WebGL, sin red…), usa OpenStreetMap. */
export async function addBasemap(map: L.Map, Lf: typeof L): Promise<void> {
  // El mapa puede cerrarse mientras se carga el estilo (al cambiar de página, o el
  // doble montaje de React en desarrollo): entonces no se añade nada.
  let gone = false;
  map.once("unload", () => (gone = true));
  try {
    const [{ default: maplibreGL }, style] = await Promise.all([
      import("@maplibre/maplibre-gl-leaflet"),
      fetch(STYLE_URL).then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json() as Promise<Style>;
      }),
      import("maplibre-gl/dist/maplibre-gl.css"),
    ]);
    if (gone) return; // la página ya se cerró
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    maplibreGL({ style: simplify(style) as any, attribution: "© OpenStreetMap © OpenFreeMap" } as any).addTo(map);
  } catch {
    if (gone) return;
    Lf.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "© OpenStreetMap",
    }).addTo(map);
  }
}
