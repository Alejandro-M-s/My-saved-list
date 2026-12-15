import { useSyncExternalStore } from "react";

/** Hash-based routing so the app works on any static host. */
export type Route =
  | { name: "home" }
  | { name: "category"; id: string }
  | { name: "item"; id: string }
  | { name: "add"; url?: string; text?: string; note?: string; desc?: string; img?: string }
  | { name: "search" }
  | { name: "map" }
  | { name: "settings" }
  | { name: "categories" };

export function parse(hash: string): Route {
  const [path, query = ""] = hash.replace(/^#/, "").split("?");
  const parts = path.split("/").filter(Boolean);
  const q = new URLSearchParams(query);
  if (parts[0] === "c" && parts[1]) return { name: "category", id: decodeURIComponent(parts[1]) };
  if (parts[0] === "i" && parts[1]) return { name: "item", id: decodeURIComponent(parts[1]) };
  if (parts[0] === "add")
    return {
      name: "add",
      url: q.get("url") ?? q.get("u") ?? undefined,
      text: q.get("text") ?? undefined,
      note: q.get("note") ?? q.get("c") ?? undefined,
      desc: q.get("desc") ?? undefined,
      img: q.get("img") ?? undefined,
    };
  if (parts[0] === "buscar") return { name: "search" };
  if (parts[0] === "mapa") return { name: "map" };
  if (parts[0] === "ajustes") return { name: "settings" };
  if (parts[0] === "categorias") return { name: "categories" };
  return { name: "home" };
}

export function href(r: Route): string {
  switch (r.name) {
    case "home":
      return "#/";
    case "category":
      return `#/c/${encodeURIComponent(r.id)}`;
    case "item":
      return `#/i/${encodeURIComponent(r.id)}`;
    case "search":
      return "#/buscar";
    case "map":
      return "#/mapa";
    case "settings":
      return "#/ajustes";
    case "categories":
      return "#/categorias";
    case "add": {
      const q = new URLSearchParams();
      if (r.url) q.set("url", r.url);
      if (r.text) q.set("text", r.text);
      if (r.note) q.set("note", r.note);
      if (r.desc) q.set("desc", r.desc);
      if (r.img) q.set("img", r.img);
      const s = q.toString();
      return `#/add${s ? `?${s}` : ""}`;
    }
  }
}

export function go(r: Route) {
  location.hash = href(r);
}

/**
 * Incoming shares (iPhone Shortcut, Android Share Target, browser bookmarklet) arrive
 * in the query string (?url=...&c=... or ?u=...&c=...&text=...). Forward to #/add and clean the URL.
 */
export function takeIncomingShare() {
  const q = new URLSearchParams(location.search);
  const url = q.get("url") ?? q.get("u") ?? undefined;
  const text = q.get("text") ?? q.get("title") ?? undefined;
  const note = q.get("note") ?? q.get("c") ?? undefined;
  const desc = q.get("desc") ?? undefined;
  const img = q.get("img") ?? undefined;
  if (!url && !text) return;
  history.replaceState(null, "", location.pathname + href({ name: "add", url, text, note, desc, img }));
}

function subscribe(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}

export function useHash(): string {
  return useSyncExternalStore(subscribe, () => location.hash);
}
