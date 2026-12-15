import { useSyncExternalStore } from "react";
import { DEFAULT_CATEGORIES, INBOX, INBOX_ID, VIEW_CHOICES } from "../data/taxonomy";
import type { CarouselKind, Category, Item, Photo, ViewKind } from "../data/types";
import { enrichItemWithAi, hasAiConfigured, loadAiConfig } from "./ai";
import { mergeBackupItems, mergeSubs } from "./backup";
import { compressImageDataUrl } from "./mediaLocal";
import {
  isIndexedDbAvailable,
  loadLocalData,
  loadLocalFallback,
  saveLocalFallback,
  saveLocalItems,
  saveLocalSubs,
} from "./localDb";
import { PALETTE } from "./palette";
import { setMapCategories } from "./places";

/**
 * 100% local application state stored inside the user's browser via IndexedDB
 * (with localStorage fallback in environments without IndexedDB). Zero external
 * database, zero accounts, zero passwords.
 */
export interface State {
  items: Item[];
  subs: Record<string, string[]>;
  loading: boolean;
  error?: string;
}

function initialState(): State {
  if (isIndexedDbAvailable()) return { items: [], subs: {}, loading: true };
  const local = loadLocalFallback();
  return { items: local.items, subs: local.subs, loading: false };
}

let state: State = initialState();
const listeners = new Set<() => void>();

/** Current state outside React (used by tests and helpers). */
export function getState(): State {
  return state;
}

function syncMapCategories() {
  setMapCategories(categoriesOf(state));
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  syncMapCategories();
  if (isIndexedDbAvailable()) {
    if (next.items !== undefined) void saveLocalItems(state.items);
    if (next.subs !== undefined) void saveLocalSubs(state.subs);
  } else {
    saveLocalFallback(state.items, state.subs);
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore(): State {
  return useSyncExternalStore(subscribe, () => state);
}

export function dismissError() {
  set({ error: undefined });
}

export async function start() {
  // Ask the browser not to evict our data when the phone runs low on space.
  try {
    void navigator.storage?.persist?.();
  } catch {
    // Not supported: nothing to do.
  }
  if (isIndexedDbAvailable()) {
    const local = await loadLocalData();
    state = { ...state, items: local.items, subs: local.subs, loading: false };
    syncMapCategories();
    listeners.forEach((l) => l());
  }
}

// ---- categories ----
//
// Everything about categories lives inside `subs` so it travels with the JSON backup:
//   _categorias : the user's own categories, one JSON string each {id, name, color, view}
//   _ajustes    : changes to built-in categories, one JSON string each {id, name?, color?, view?, hidden?}
//   _orden      : category ids in the order the user wants them

export const CUSTOM_CATEGORIES_KEY = "_categorias";
export const OVERRIDES_KEY = "_ajustes";
export const ORDER_KEY = "_orden";

interface CustomCategory {
  id: string;
  name: string;
  color?: string;
  view?: ViewKind;
}
interface Override {
  id: string;
  name?: string;
  color?: string;
  view?: ViewKind;
  hidden?: boolean;
}

const isView = (v: unknown): v is ViewKind => VIEW_CHOICES.some((c) => c.id === v);
const validColor = (c: unknown): c is string => typeof c === "string" && c !== "new" && !!PALETTE[c];

function parseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function customList(s: State): CustomCategory[] {
  return (s.subs[CUSTOM_CATEGORIES_KEY] ?? []).flatMap((raw) => {
    const c = parseJson<CustomCategory>(raw);
    return c?.id && c.name ? [c] : [];
  });
}

function customCategories(s: State): Category[] {
  return customList(s).map((c) => ({
    id: c.id,
    name: c.name,
    color: validColor(c.color) ? c.color : "rec",
    view: isView(c.view) ? c.view : "lista",
    hint: "Your category",
    subcategories: [],
  }));
}

/** Later entries win, so merging two backups never leaves stale settings behind. */
function overridesOf(s: State): Map<string, Override> {
  const map = new Map<string, Override>();
  for (const raw of s.subs[OVERRIDES_KEY] ?? []) {
    const o = parseJson<Override>(raw);
    if (o?.id) map.set(o.id, { ...map.get(o.id), ...o });
  }
  return map;
}

/** Built-in plus the user's own, before any hiding. Used to avoid id clashes. */
const allBaseIds = (s: State) => new Set([...DEFAULT_CATEGORIES.map((c) => c.id), ...customList(s).map((c) => c.id)]);

/** The categories the user sees, in the order they chose. */
export function categoriesOf(s: State): Category[] {
  const ov = overridesOf(s);
  const cats = [...DEFAULT_CATEGORIES, ...customCategories(s)].flatMap((c): Category[] => {
    const o = ov.get(c.id);
    if (o?.hidden) return [];
    return [
      {
        ...c,
        name: o?.name?.trim() || c.name,
        color: validColor(o?.color) ? o.color : c.color,
        view: isView(o?.view) ? o.view : c.view,
        subcategories: s.subs[c.id] ?? c.subcategories,
      },
    ];
  });
  const order = s.subs[ORDER_KEY] ?? [];
  if (order.length === 0) return cats;
  const rank = (id: string) => {
    const i = order.indexOf(id);
    return i === -1 ? order.length + cats.findIndex((c) => c.id === id) : i;
  };
  return [...cats].sort((a, b) => rank(a.id) - rank(b.id));
}

function writeOverride(id: string, patch: Partial<Override>) {
  const current = overridesOf(state).get(id) ?? { id };
  const others = (state.subs[OVERRIDES_KEY] ?? []).filter((raw) => parseJson<Override>(raw)?.id !== id);
  setSubs(OVERRIDES_KEY, [...others, JSON.stringify({ ...current, ...patch, id })]);
}

/** Creates a category of the user's own. Returns the existing one's id if the name is already taken. */
export function addCategory(name: string, opts: { color?: string; view?: ViewKind } = {}): string | null {
  const n = name.trim().replace(/\s+/g, " ").slice(0, 40);
  if (!n) return null;
  const cats = categoriesOf(state);
  const same = cats.find((c) => c.name.toLocaleLowerCase("en") === n.toLocaleLowerCase("en"));
  if (same) return same.id;
  const slug =
    n
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "category";
  const used = allBaseIds(state);
  const taken = (id: string) => id === INBOX_ID || id.startsWith("_") || used.has(id);
  let id = slug;
  for (let i = 2; taken(id); i++) id = `${slug}-${i}`;
  const uses = (k: string) => cats.filter((c) => c.color === k).length;
  const color = validColor(opts.color)
    ? opts.color
    : Object.keys(PALETTE)
        .filter((k) => k !== "new")
        .sort((a, b) => uses(a) - uses(b))[0];
  const view = isView(opts.view) ? opts.view : "lista";
  setSubs(CUSTOM_CATEGORIES_KEY, [...(state.subs[CUSTOM_CATEGORIES_KEY] ?? []), JSON.stringify({ id, name: n, color, view } satisfies CustomCategory)]);
  return id;
}

/** Changes name, color or display style of any category (built-in or your own). */
export function updateCategory(id: string, patch: { name?: string; color?: string; view?: ViewKind }) {
  if (id === INBOX_ID) return;
  const clean: Partial<Override> = {};
  const name = patch.name?.trim().replace(/\s+/g, " ").slice(0, 40);
  if (name) clean.name = name;
  if (validColor(patch.color)) clean.color = patch.color;
  if (isView(patch.view)) clean.view = patch.view;
  if (Object.keys(clean).length === 0) return;

  const customRaw = state.subs[CUSTOM_CATEGORIES_KEY] ?? [];
  if (customRaw.some((raw) => parseJson<CustomCategory>(raw)?.id === id)) {
    setSubs(
      CUSTOM_CATEGORIES_KEY,
      customRaw.map((raw) => {
        const c = parseJson<CustomCategory>(raw);
        return c?.id === id ? JSON.stringify({ ...c, ...clean }) : raw;
      }),
    );
  } else {
    writeOverride(id, clean);
  }
}

/** Removes a category. Its cards are never lost: they go back to the Inbox. Returns how many moved. */
export function deleteCategory(id: string): number {
  if (id === INBOX_ID) return 0;
  const moved = state.items.filter((it) => it.categoryId === id).length;
  const subs = { ...state.subs };
  const customRaw = subs[CUSTOM_CATEGORIES_KEY] ?? [];
  if (customRaw.some((raw) => parseJson<CustomCategory>(raw)?.id === id)) {
    subs[CUSTOM_CATEGORIES_KEY] = customRaw.filter((raw) => parseJson<CustomCategory>(raw)?.id !== id);
    delete subs[id];
  } else {
    const current = overridesOf(state).get(id) ?? { id };
    subs[OVERRIDES_KEY] = [
      ...(subs[OVERRIDES_KEY] ?? []).filter((raw) => parseJson<Override>(raw)?.id !== id),
      JSON.stringify({ ...current, id, hidden: true }),
    ];
  }
  if (subs[ORDER_KEY]) subs[ORDER_KEY] = subs[ORDER_KEY].filter((x) => x !== id);
  set({
    items: state.items.map((it) => (it.categoryId === id ? { ...it, categoryId: INBOX_ID, subcategory: undefined } : it)),
    subs,
  });
  return moved;
}

/** Moves a category one place up (-1) or down (+1) on the home screen. */
export function moveCategory(id: string, dir: -1 | 1) {
  const ids = categoriesOf(state).map((c) => c.id);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i === -1 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  setSubs(ORDER_KEY, ids);
}

/** Brings back every built-in category with its original name, color, style and order. Your own stay. */
export function resetCategories() {
  const subs = { ...state.subs };
  delete subs[OVERRIDES_KEY];
  delete subs[ORDER_KEY];
  set({ subs });
}

export function categoryById(s: State, id: string): Category {
  return categoriesOf(s).find((c) => c.id === id) ?? INBOX;
}

// ---- items ----

export function newId(): string {
  return crypto.randomUUID();
}

export function addItem(item: Item) {
  set({ items: [item, ...state.items] });
}

export function updateItem(id: string, patch: Partial<Item>) {
  set({ items: state.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
}

export function removeItem(id: string) {
  set({ items: state.items.filter((it) => it.id !== id) });
}

export function optionUrl(url: string, n: number): string {
  return `${url.split("#")[0]}#foto-${n}`;
}

function rereadDetails(it: Item): Item["details"] {
  const { investigar: _i, indicaciones: _r, ...rest } = it.details;
  return it.status === "listo" || it.status === "revisar" ? { ...rest, releer: true } : rest;
}

export function rereadItem(id: string, note: string) {
  const it = state.items.find((x) => x.id === id);
  if (!it) return;
  const t = note.trim();
  updateItem(id, { note: t || undefined, details: rereadDetails(it), status: "pendiente" });
}

export function finishCarousel(id: string, kind: CarouselKind, photos: Photo[]): number {
  const it = state.items.find((x) => x.id === id);
  if (!it) return 0;
  const details = { ...rereadDetails(it), carrusel: kind };
  const status = "pendiente" as const;
  if (kind === "guia") {
    const clean = photos.map(({ intro: _, ...p }) => p);
    updateItem(id, { photos: clean, thumbnail: (clean.find((p) => p.keep) ?? clean[0])?.url, details, status });
    return 1;
  }
  const chosen = photos.map((p, i) => ({ p, i })).filter(({ p }) => p.keep && !p.intro);
  if (chosen.length === 0) return 0;
  const intro = photos.filter((p) => p.intro).map((p) => ({ ...p, keep: false }));
  const [first, ...rest] = chosen;
  updateItem(id, {
    photos: photos.map((p, i) => ({ ...p, keep: i === first.i })),
    thumbnail: first.p.url,
    details,
    status,
  });
  let n = 1;
  for (const { p, i } of rest) {
    const url = optionUrl(it.url, i + 1);
    if (findByUrl(url)) continue;
    addItem({
      id: newId(),
      url,
      source: it.source,
      createdAt: it.createdAt,
      author: it.author,
      caption: it.caption,
      thumbnail: p.url,
      photos: [...intro, { url: p.url, keep: true }],
      title: it.title,
      categoryId: it.categoryId,
      subcategory: it.subcategory,
      tags: [],
      note: it.note,
      done: false,
      status: "pendiente",
      details: { carrusel: "opciones" },
    });
    n++;
  }
  return n;
}

// ---- BYOK AI enrichment ----

export async function enrichItem(id: string, extraFrames?: string[]): Promise<{ ok: true } | { ok: false; reason: "no-config" | "error"; message: string }> {
  const cfg = loadAiConfig();
  if (!hasAiConfigured(cfg)) {
    return { ok: false, reason: "no-config", message: "Add your OpenAI, Gemini, or Anthropic API key in Settings." };
  }
  const it = state.items.find((x) => x.id === id);
  if (!it) return { ok: false, reason: "error", message: "This card no longer exists." };

  const prevStatus = it.status;
  updateItem(id, { status: "procesando" });
  try {
    const { patch, newSubcategory } = await enrichItemWithAi(it, categoriesOf(state), cfg, extraFrames);
    if (newSubcategory) {
      addSubcategory(newSubcategory.categoryId, newSubcategory.name);
    }
    updateItem(id, patch);
    return { ok: true };
  } catch (e) {
    updateItem(id, { status: prevStatus === "procesando" ? "pendiente" : prevStatus });
    return { ok: false, reason: "error", message: e instanceof Error ? e.message : "Could not enrich with AI." };
  }
}

export async function enrichPending(
  limit = 10,
): Promise<{ done: number; failed: number; noConfig?: boolean; message?: string }> {
  const cfg = loadAiConfig();
  if (!hasAiConfigured(cfg)) {
    return { done: 0, failed: 0, noConfig: true, message: "Add your API key in Settings to enrich cards with AI." };
  }
  const targets = state.items.filter((i) => i.status === "pendiente").slice(0, limit);
  if (targets.length === 0) return { done: 0, failed: 0, message: "No pending cards." };

  let done = 0;
  let failed = 0;
  let lastErr: string | undefined;
  for (const it of targets) {
    const r = await enrichItem(it.id);
    if (r.ok) done++;
    else {
      failed++;
      lastErr = r.message;
    }
  }
  return { done, failed, message: lastErr };
}

export async function compactThumbnails(): Promise<{ updated: number; savedBytes: number }> {
  let updated = 0;
  let savedBytes = 0;
  const nextItems = await Promise.all(
    state.items.map(async (it) => {
      if (!it.thumbnail?.startsWith("data:image/")) return it;
      const before = it.thumbnail.length;
      const compressed = await compressImageDataUrl(it.thumbnail);
      if (compressed.length < before) {
        updated++;
        savedBytes += before - compressed.length;
        return { ...it, thumbnail: compressed };
      }
      return it;
    }),
  );
  if (updated > 0) set({ items: nextItems });
  return { updated, savedBytes };
}

// ---- JSON backup export / import ----

export function importBackup(
  incoming: { items: Item[]; subs: Record<string, string[]> },
  mode: "merge" | "replace" = "merge",
): { added: number; skipped: number } {
  if (mode === "replace") {
    set({ items: incoming.items, subs: incoming.subs });
    return { added: incoming.items.length, skipped: 0 };
  }

  const merged = mergeBackupItems(state.items, incoming.items);
  const mergedSubs = mergeSubs(state.subs, incoming.subs);
  set({ items: merged.items, subs: mergedSubs });
  return { added: merged.added.length, skipped: merged.skipped };
}

export function removeSamples() {
  set({ items: state.items.filter((it) => !it.sample) });
}

export function findByUrl(url: string): Item | undefined {
  return state.items.find((it) => it.url === url);
}

// ---- subcategories ----

function setSubs(categoryId: string, subs: string[]) {
  set({ subs: { ...state.subs, [categoryId]: subs } });
}

function currentSubs(categoryId: string): string[] {
  return categoryById(state, categoryId).subcategories;
}

export function addSubcategory(categoryId: string, name: string): string | null {
  const n = name.trim().replace(/\s+/g, " ");
  if (!n) return null;
  const same = currentSubs(categoryId).find((x) => x.toLocaleLowerCase("en") === n.toLocaleLowerCase("en"));
  if (same) return same;
  setSubs(categoryId, [...currentSubs(categoryId), n]);
  return n;
}

function moveItems(categoryId: string, from: string, to: string | undefined) {
  set({
    items: state.items.map((it) => (it.categoryId === categoryId && it.subcategory === from ? { ...it, subcategory: to } : it)),
  });
}

export function renameSubcategory(categoryId: string, from: string, to: string) {
  const n = to.trim();
  if (!n || n === from) return;
  moveItems(categoryId, from, n);
  setSubs(categoryId, [...new Set(currentSubs(categoryId).map((s) => (s === from ? n : s)))]);
}

export function deleteSubcategory(categoryId: string, name: string) {
  moveItems(categoryId, name, undefined);
  setSubs(
    categoryId,
    currentSubs(categoryId).filter((s) => s !== name),
  );
}

export { INBOX_ID };
