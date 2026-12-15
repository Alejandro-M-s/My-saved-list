import { useState } from "react";
import type { Category, Item } from "../data/types";
import { buildBackup } from "../lib/backup";
import { getFilters } from "../lib/browse";
import { filterByPlace, shortPlace } from "../lib/places";
import { useStore } from "../lib/store";

function pendingLabel(view: string): string {
  if (view === "restaurantes") return "Only to visit";
  if (view === "escaparate") return "Only to buy";
  if (view === "carteles") return "Only unwatched";
  return "Only pending";
}

function formatListText(title: string, items: Item[]): string {
  const lines = items.map((it, idx) => {
    const meta = [it.subcategory, shortPlace(it), it.details.price].filter(Boolean).join(" · ");
    return `${idx + 1}. ${it.title}${meta ? ` (${meta})` : ""}\n   ${it.url.split("#")[0]}`;
  });
  return `${title} (${items.length})\n\n${lines.join("\n\n")}`;
}

export function ShareSheet({ cat, subsInUse }: { cat: Category; subsInUse: string[] }) {
  const s = useStore();
  const current = getFilters(cat.id);
  const [subs, setSubs] = useState<string[]>(current.sub ? [current.sub] : []);
  const [place, setPlace] = useState<string[]>(current.place);
  const [pending, setPending] = useState(current.status === "pendiente");
  const [title, setTitle] = useState(cat.name);
  const [msg, setMsg] = useState("");

  const label = pendingLabel(cat.view);
  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(""), 2500);
  };
  const toggleSub = (sub: string) => setSubs(subs.includes(sub) ? subs.filter((x) => x !== sub) : [...subs, sub]);
  const options = [...new Set([...cat.subcategories, ...subsInUse])];

  const filtered = filterByPlace(
    s.items.filter(
      (i) =>
        i.categoryId === cat.id &&
        (subs.length === 0 || (i.subcategory ? subs.includes(i.subcategory) : false)) &&
        (!pending || !i.done),
    ),
    place,
  );

  const shareAsText = async () => {
    if (filtered.length === 0) return flash("Nothing matches these filters.");
    const text = formatListText(title.trim() || cat.name, filtered);
    try {
      if (navigator.share) {
        await navigator.share({ title: title.trim() || cat.name, text });
        return flash("Shared");
      }
      await navigator.clipboard.writeText(text);
      flash("List copied to clipboard");
    } catch {
      // User dismissed share sheet.
    }
  };

  const exportCategoryJson = () => {
    if (filtered.length === 0) return flash("Nothing matches these filters.");
    const payload = buildBackup(filtered, s.subs[cat.id] ? { [cat.id]: s.subs[cat.id] } : {});
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${(title.trim() || cat.id).toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    flash(`Exported ${filtered.length} ${filtered.length === 1 ? "card" : "cards"}`);
  };

  return (
    <section className="edit share-sheet">
      <p className="small muted">
        All your data stays local on your device. Share a filtered list as readable text (great for WhatsApp or Messages) or export it as JSON so someone else can import it into their own Guardados app.
      </p>

      <label htmlFor={`share-t-${cat.id}`}>List title</label>
      <input id={`share-t-${cat.id}`} value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />

      {options.length > 0 && (
        <>
          <label>Include</label>
          <div className="chips wrap" role="group" aria-label="Subcategories">
            <button className={`chip ${subs.length === 0 ? "on" : ""}`} aria-pressed={subs.length === 0} onClick={() => setSubs([])}>
              All
            </button>
            {options.map((sub) => (
              <button key={sub} className={`chip ${subs.includes(sub) ? "on" : ""}`} aria-pressed={subs.includes(sub)} onClick={() => toggleSub(sub)}>
                {sub}
              </button>
            ))}
          </div>
        </>
      )}
      {place.length > 0 && (
        <div className="chips">
          <span className="chip on">
            Only {place[place.length - 1]}
            <button className="linkbtn" aria-label="Remove location filter" onClick={() => setPlace([])}>×</button>
          </span>
        </div>
      )}
      <label className="inline" htmlFor={`share-p-${cat.id}`}>
        <input id={`share-p-${cat.id}`} type="checkbox" checked={pending} onChange={(e) => setPending(e.target.checked)} />
        {label}
      </label>

      <div className="btns">
        <button className="btn pri" type="button" onClick={() => void shareAsText()}>
          Share as text ({filtered.length})
        </button>
        <button className="btn" type="button" onClick={exportCategoryJson}>
          Export JSON
        </button>
      </div>
      {msg && <p className="toast" role="status">{msg}</p>}
    </section>
  );
}
