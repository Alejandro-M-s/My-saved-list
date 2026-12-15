import { useState } from "react";
import { CatTag, Thumb } from "../components";
import { href } from "../lib/router";
import { categoryById, useStore } from "../lib/store";

const norm = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export function SearchPage() {
  const s = useStore();
  const [q, setQ] = useState("");
  const words = norm(q).split(/\s+/).filter(Boolean);
  const results = words.length
    ? s.items.filter((it) => {
        const hay = norm(
          [it.title, it.summary, it.subcategory, it.note, it.author, ...(it.place?.path ?? []), ...it.tags, ...(it.details.dishes ?? []), it.details.cuisine]
            .filter(Boolean)
            .join(" "),
        );
        return words.every((w) => hay.includes(w));
      })
    : [];

  return (
    <div className="page">
      <input
        id="q"
        className="search-input"
        type="search"
        autoFocus
        placeholder="Ramen Madrid, Menorca, gift…"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Search"
      />
      {words.length > 0 && results.length === 0 && <p className="empty">Nothing matching “{q}”.</p>}
      <div className="stack">
        {results.map((it) => {
          const c = categoryById(s, it.categoryId);
          return (
            <a key={it.id} className="row" href={href({ name: "item", id: it.id })}>
              <Thumb item={it} color={c.color} className="row-th" />
              <div>
                <h3>{it.title}</h3>
                <CatTag cat={c} sub={it.subcategory} />
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
