import type { EnrichStatus, Item, Photo, Pick } from "../data/types";
import { safeLink } from "./product";

export interface BackupPayload {
  version: 1;
  exportedAt: string;
  items: Item[];
  subs: Record<string, string[]>;
}

const VALID_STATUSES: EnrichStatus[] = ["pendiente", "procesando", "listo", "revisar", "elegir"];
const VALID_DIFFICULTIES = new Set(["Easy", "Medium", "Hard", "Fácil", "Media", "Difícil"]);

const asString = (v: unknown): string | undefined => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const asNumber = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const asStringArray = (v: unknown): string[] | undefined => {
  if (!Array.isArray(v)) return undefined;
  const list = v.filter((x): x is string => typeof x === "string" && x.trim() !== "").map((x) => x.trim());
  return list.length ? list : undefined;
};

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  return "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function normalizePhotos(v: unknown): Photo[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const list = v
    .map((p): Photo | null => {
      if (typeof p === "string" && p.trim()) return { url: p.trim(), keep: true };
      if (!p || typeof p !== "object") return null;
      const o = p as Record<string, unknown>;
      const url = asString(o.url);
      if (!url) return null;
      return { url, keep: o.keep !== false, ...(o.intro === true ? { intro: true } : {}) };
    })
    .filter((p): p is Photo => p !== null);
  return list.length ? list : undefined;
}

function normalizePicks(v: unknown): Pick[] | undefined {
  if (!Array.isArray(v)) return undefined;
  const list = v
    .map((p): Pick | null => {
      if (!p || typeof p !== "object") return null;
      const o = p as Record<string, unknown>;
      const name = asString(o.name);
      if (!name) return null;
      return { name, note: asString(o.note), price: asString(o.price), link: safeLink(asString(o.link)) };
    })
    .filter((p): p is Pick => p !== null);
  return list.length ? list : undefined;
}

function normalizeItem(raw: unknown): Item | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const url = asString(o.url);
  if (!url) return null;

  const rawPlace = o.place && typeof o.place === "object" && !Array.isArray(o.place) ? (o.place as Record<string, unknown>) : null;
  const place = rawPlace
    ? {
        path: asStringArray(rawPlace.path) ?? [],
        address: asString(rawPlace.address),
        lat: asNumber(rawPlace.lat),
        lng: asNumber(rawPlace.lng),
      }
    : undefined;

  const rawDetails = o.details && typeof o.details === "object" && !Array.isArray(o.details) ? (o.details as Record<string, unknown>) : {};
  const difficulty = typeof rawDetails.difficulty === "string" && VALID_DIFFICULTIES.has(rawDetails.difficulty)
    ? (rawDetails.difficulty as Item["details"]["difficulty"])
    : undefined;

  const details: Item["details"] = {
    cuisine: asString(rawDetails.cuisine),
    price: asString(rawDetails.price),
    dishes: asStringArray(rawDetails.dishes),
    rating: asNumber(rawDetails.rating),
    store: asString(rawDetails.store),
    minutes: asNumber(rawDetails.minutes),
    difficulty,
    ingredients: asStringArray(rawDetails.ingredients),
    format: asString(rawDetails.format),
    brand: asString(rawDetails.brand),
    model: asString(rawDetails.model),
    year: asNumber(rawDetails.year),
    link: safeLink(asString(rawDetails.link)),
    picks: normalizePicks(rawDetails.picks),
    points: asStringArray(rawDetails.points),
    carrusel: rawDetails.carrusel === "guia" || rawDetails.carrusel === "opciones" ? rawDetails.carrusel : undefined,
    enMapa: rawDetails.enMapa === true ? true : undefined,
    grupo: asString(rawDetails.grupo),
  };

  const status = typeof o.status === "string" && VALID_STATUSES.includes(o.status as EnrichStatus) ? (o.status as EnrichStatus) : "listo";

  return {
    id: asString(o.id) ?? makeId(),
    url,
    source: o.source === "tiktok" ? "tiktok" : "otro",
    createdAt: asString(o.createdAt) ?? new Date().toISOString(),
    author: asString(o.author),
    thumbnail: (asString(o.thumbnail)?.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i)?.[0]) ?? safeLink(asString(o.thumbnail)),
    caption: asString(o.caption),
    photos: normalizePhotos(o.photos),
    videoDrive: safeLink(asString(o.videoDrive)),
    title: asString(o.title) ?? "Saved link",
    categoryId: asString(o.categoryId) ?? "por-ordenar",
    subcategory: asString(o.subcategory),
    place,
    tags: asStringArray(o.tags) ?? [],
    summary: asString(o.summary),
    note: asString(o.note),
    done: o.done === true,
    status,
    details,
  };
}

function normalizeSubs(raw: unknown): Record<string, string[]> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const list = asStringArray(v);
    if (list) out[k] = [...new Set(list)];
  }
  return out;
}

export function buildBackup(items: Item[], subs: Record<string, string[]>): BackupPayload {
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    items,
    subs,
  };
}

export function downloadBackup(items: Item[], subs: Record<string, string[]>): void {
  const payload = buildBackup(items, subs);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const date = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `guardados-backup-${date}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function parseBackup(rawText: string): { items: Item[]; subs: Record<string, string[]> } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }

  let rawItems: unknown;
  let rawSubs: unknown = {};
  if (Array.isArray(parsed)) {
    rawItems = parsed;
  } else if (parsed && typeof parsed === "object") {
    const obj = parsed as Record<string, unknown>;
    rawItems = obj.items;
    rawSubs = obj.subs;
  } else {
    throw new Error("JSON must be a Guardados backup or an array of saved cards.");
  }

  if (!Array.isArray(rawItems)) {
    throw new Error("The file does not contain a valid items array.");
  }

  const items = rawItems.map(normalizeItem).filter((x): x is Item => x !== null);
  if (rawItems.length > 0 && items.length === 0) {
    throw new Error("No valid saved cards with a URL were found in this file.");
  }

  return { items, subs: normalizeSubs(rawSubs) };
}

export function mergeBackupItems(existing: Item[], incoming: Item[]): { items: Item[]; added: Item[]; skipped: number } {
  const seenUrls = new Set(existing.map((i) => i.url));
  const seenIds = new Set(existing.map((i) => i.id));
  const added: Item[] = [];
  let skipped = 0;

  for (const item of incoming) {
    if (seenUrls.has(item.url)) {
      skipped++;
      continue;
    }
    const id = seenIds.has(item.id) ? makeId() : item.id;
    seenUrls.add(item.url);
    seenIds.add(id);
    added.push({ ...item, id });
  }

  return {
    items: [...added, ...existing].sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? "")),
    added,
    skipped,
  };
}

export function mergeSubs(existing: Record<string, string[]>, incoming: Record<string, string[]>): Record<string, string[]> {
  const out: Record<string, string[]> = { ...existing };
  for (const [k, list] of Object.entries(incoming)) {
    out[k] = [...new Set([...(out[k] ?? []), ...list])];
  }
  return out;
}
