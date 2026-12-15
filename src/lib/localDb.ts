import { SAMPLE_ITEMS } from "../data/samples";
import type { Item } from "../data/types";

const DB_NAME = "guardados-local";
const DB_VERSION = 1;
const ITEMS_STORE = "items";
const META_STORE = "meta";

export const LEGACY_ITEMS_KEY = "guardados.items.v1";
export const LEGACY_SUBS_KEY = "guardados.subcategorias.v1";

export function isIndexedDbAvailable(): boolean {
  return typeof indexedDB !== "undefined";
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB request error"));
  });
}

function txPromise(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction error"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(ITEMS_STORE)) db.createObjectStore(ITEMS_STORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(META_STORE)) db.createObjectStore(META_STORE, { keyPath: "key" });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open IndexedDB"));
  });
}

function readLegacyLocalStorage(): { items: Item[]; subs: Record<string, string[]>; hadData: boolean } {
  try {
    const rawItems = localStorage.getItem(LEGACY_ITEMS_KEY);
    const rawSubs = localStorage.getItem(LEGACY_SUBS_KEY);
    const parsedItems = rawItems ? (JSON.parse(rawItems) as unknown) : null;
    const parsedSubs = rawSubs ? (JSON.parse(rawSubs) as unknown) : null;
    const hasItems = Array.isArray(parsedItems);
    const hasSubs = !!parsedSubs && typeof parsedSubs === "object" && !Array.isArray(parsedSubs);
    return {
      items: hasItems ? (parsedItems as Item[]) : SAMPLE_ITEMS,
      subs: hasSubs ? (parsedSubs as Record<string, string[]>) : {},
      hadData: hasItems || hasSubs,
    };
  } catch {
    return { items: SAMPLE_ITEMS, subs: {}, hadData: false };
  }
}

export function loadLocalFallback(): { items: Item[]; subs: Record<string, string[]> } {
  const { items, subs } = readLegacyLocalStorage();
  return { items, subs };
}

export function saveLocalFallback(items: Item[], subs: Record<string, string[]>): void {
  try {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(LEGACY_ITEMS_KEY, JSON.stringify(items));
    localStorage.setItem(LEGACY_SUBS_KEY, JSON.stringify(subs));
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}

let dbPromise: Promise<IDBDatabase> | null = null;
function getDb(): Promise<IDBDatabase> {
  if (!dbPromise) dbPromise = openDb();
  return dbPromise;
}

let writeQueue: Promise<void> = Promise.resolve();
function enqueue(task: () => Promise<void>): Promise<void> {
  writeQueue = writeQueue.then(task).catch(() => {});
  return writeQueue;
}

/** Loads items and subcategories from IndexedDB, migrating legacy localStorage data on first run. */
export async function loadLocalData(): Promise<{ items: Item[]; subs: Record<string, string[]> }> {
  if (!isIndexedDbAvailable()) return loadLocalFallback();
  try {
    const db = await getDb();
    const tx = db.transaction([ITEMS_STORE, META_STORE], "readonly");
    const initEntry = await reqPromise<{ key: string; value: unknown } | undefined>(tx.objectStore(META_STORE).get("initialized"));
    const subsEntry = await reqPromise<{ key: string; value: unknown } | undefined>(tx.objectStore(META_STORE).get("subs"));
    const storedItems = await reqPromise<Item[]>(tx.objectStore(ITEMS_STORE).getAll());
    await txPromise(tx);

    if (!initEntry?.value) {
      const legacy = readLegacyLocalStorage();
      const writeTx = db.transaction([ITEMS_STORE, META_STORE], "readwrite");
      const itemsStore = writeTx.objectStore(ITEMS_STORE);
      for (const item of legacy.items) itemsStore.put(item);
      const metaStore = writeTx.objectStore(META_STORE);
      metaStore.put({ key: "subs", value: legacy.subs });
      metaStore.put({ key: "initialized", value: true });
      await txPromise(writeTx);
      return { items: legacy.items, subs: legacy.subs };
    }

    const items = storedItems.sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
    const subs = subsEntry?.value && typeof subsEntry.value === "object" && !Array.isArray(subsEntry.value)
      ? (subsEntry.value as Record<string, string[]>)
      : {};
    return { items, subs };
  } catch {
    return loadLocalFallback();
  }
}

export function saveLocalItems(items: Item[]): Promise<void> {
  if (!isIndexedDbAvailable()) {
    saveLocalFallback(items, loadLocalFallback().subs);
    return Promise.resolve();
  }
  return enqueue(async () => {
    const db = await getDb();
    const tx = db.transaction([ITEMS_STORE, META_STORE], "readwrite");
    const store = tx.objectStore(ITEMS_STORE);
    store.clear();
    for (const item of items) store.put(item);
    tx.objectStore(META_STORE).put({ key: "initialized", value: true });
    await txPromise(tx);
  });
}

export function saveLocalSubs(subs: Record<string, string[]>): Promise<void> {
  if (!isIndexedDbAvailable()) {
    saveLocalFallback(loadLocalFallback().items, subs);
    return Promise.resolve();
  }
  return enqueue(async () => {
    const db = await getDb();
    const tx = db.transaction([META_STORE], "readwrite");
    const store = tx.objectStore(META_STORE);
    store.put({ key: "subs", value: subs });
    store.put({ key: "initialized", value: true });
    await txPromise(tx);
  });
}
