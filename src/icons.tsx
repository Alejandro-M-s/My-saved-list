/** Silueta de cada categoría (trazo, 24×24). */
export const PATHS: Record<string, string> = {
  restaurantes: "M7 3v7a2 2 0 0 0 2 2v9 M5 3v5a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V3 M9 3v5 M18 21V3c-2 1-3 4-3 8h3",
  "cafes-bares": "M4 8h13v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M17 10h1.5a2.5 2.5 0 0 1 0 5H17 M8 3c0 1.5 1 1.5 1 3 M12 3c0 1.5 1 1.5 1 3 M3 21h16",
  viajes: "M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  experiencias: "M12 3l2.4 5.6L20 9.3l-4.3 3.9 1.2 5.8L12 16l-4.9 3 1.2-5.8L4 9.3l5.6-.7z",
  ver: "M4 5h7a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z M20 5h-5a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h5z",
  recetas: "M6 13a4 4 0 0 1 1-7.9A5 5 0 0 1 17 5a4 4 0 0 1 1 8v7H6z M6 16h12",
  wishlist: "M12 20s-8-4.9-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.1 12 20 12 20z",
  regalos: "M4 11h16v10H4z M3 7h18v4H3z M12 7v14 M12 7C10 3 6.5 4 7.5 6.5 8.2 8 12 7 12 7z M12 7c2-4 5.5-3 4.5-.5C15.8 8 12 7 12 7z",
  casa: "M4 11l8-7 8 7 M6 9.5V20h12V9.5 M10 20v-5h4v5",
  estilo: "M12 5a2 2 0 1 1 2 2c-1 0-2 .8-2 2 M12 9l-9 7h18z",
  deporte: "M6 7v10 M3 9.5v5 M18 7v10 M21 9.5v5 M6 12h12",
  utiles: "M14.5 5.5a4 4 0 0 0 5 5L11 19a2.1 2.1 0 0 1-3-3l8.5-8.5a4 4 0 0 0-2-2z",
  ideas: "M9 18h6 M10 21h4 M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z",
  "por-ordenar": "M3 13l3-8h12l3 8v6H3z M3 13h5l1 2h6l1-2h5",
};

/** Las categorías que creas tú: una carpeta. */
export const CUSTOM_PATH = "M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z";

export function CatIcon({ id, className = "", size = 24 }: { id: string; className?: string; size?: number }) {
  const d = PATHS[id] ?? CUSTOM_PATH;
  return (
    <svg className={`caticon ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

/** Iconos de la interfaz (trazo, 24×24). */
const UI: Record<string, string> = {
  share: "M12 3v12 M7.5 7.5L12 3l4.5 4.5 M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7",
  edit: "M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z M13.5 6.5l4 4",
  pin: "M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z M12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z",
  route: "M6 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M18 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4z M8 17h6.5a3.5 3.5 0 0 0 0-7h-5a3.5 3.5 0 0 1 0-7H16",
  link: "M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5",
  bag: "M5 8h14l-1 12H6z M9 8V6a3 3 0 0 1 6 0v2",
  play: "M8 5v14l11-7z",
  filter: "M4 6h16 M7 12h10 M10 18h4",
  map: "M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z M9 4v14 M15 6v14",
  list: "M8 6h12 M8 12h12 M8 18h12 M4 6h.01 M4 12h.01 M4 18h.01",
  check: "M5 12.5l4.5 4.5L19 7.5",
  close: "M6 6l12 12 M18 6L6 18",
  copy: "M9 9h10v11H9z M5 15V4h10",
  drive: "M8 4h8l5 9-4 7H7l-4-7z M3 13h18 M8 4l9 16 M16 4L7 20",
  spark: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z",
  photos: "M4 6h16v12H4z M4 15l4.5-4.5L13 15l2.5-2.5L20 17",
  back: "M15 5l-7 7 7 7",
  more: "M5 12h.01 M12 12h.01 M19 12h.01",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z M12 7v5l3 2",
  euro: "M17 6.5A6.5 6.5 0 1 0 17 17.5 M4 10h9 M4 14h9",
  store: "M4 9l1.5-5h13L20 9 M4 9v11h16V9 M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0 2.7 2.7 0 0 0 5.3 0 M10 20v-5h4v5",
  chef: "M6 13a4 4 0 0 1 1-7.9A5 5 0 0 1 17 5a4 4 0 0 1 1 8v7H6z M6 16h12",
  gauge: "M4 18a8 8 0 1 1 16 0 M12 18l4-6",
  user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6",
  calendar: "M4 6h16v14H4z M4 10h16 M8 3v4 M16 3v4",
  locate: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M12 2v3 M12 19v3 M2 12h3 M19 12h3",
  sort: "M7 4v16 M3.5 16.5L7 20l3.5-3.5 M17 20V4 M13.5 7.5L17 4l3.5 3.5",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z M20 20l-4-4",
  chevron: "M9 5l7 7-7 7",
  heart: "M12 20s-8-4.9-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.1 12 20 12 20z",
  tag: "M3 12V4h8l10 10-8 8z M7.5 8.5h.01",
  home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
};

export function Icon({ name, className = "", size = 20 }: { name: keyof typeof UI | string; className?: string; size?: number }) {
  return (
    <svg className={`ico ${className}`} width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path d={UI[name] ?? UI.more} />
    </svg>
  );
}
