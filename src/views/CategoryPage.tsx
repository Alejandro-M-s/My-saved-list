import { isPending } from "../data/types";
import { useMemo, useState } from "react";
import { PlaceBar, SelectWithNew, Sheet, Thumb, stagger } from "../components";
import { CatIcon, Icon } from "../icons";
import type { Category, Item } from "../data/types";
import { MiniCard, PinMap } from "../PinMap";
import { getFilters, NO_FILTERS, saveFilters, setBrowse, type ListFilters, type SortBy, type StatusFilter } from "../lib/browse";
import { filterByPlace, hasOwnMap, hasPin, mapsLink, shortPlace } from "../lib/places";
import { deleteGroup, groupItems, groupNames, moveToGroup, NO_GROUP, renameGroup } from "../lib/groups";
import { href } from "../lib/router";
import { addSubcategory, categoryById, deleteSubcategory, INBOX_ID, renameSubcategory, useStore } from "../lib/store";
import { ShareSheet } from "./ShareSheet";

export function doneWords(cat: Category): { todo: string; done: string } {
  switch (cat.view) {
    case "restaurantes":
      return { todo: "To visit", done: "Visited" };
    case "escaparate":
      return { todo: "To buy", done: "Bought" };
    case "carteles":
      return { todo: "Watchlist", done: "Watched" };
    default:
      return { todo: "To do", done: "Done" };
  }
}

const SORTS: { id: SortBy; label: string }[] = [
  { id: "recientes", label: "Newest" },
  { id: "antiguos", label: "Oldest" },
  { id: "az", label: "A–Z" },
];

function sortItems(items: Item[], by: SortBy): Item[] {
  const list = [...items];
  if (by === "az") return list.sort((a, b) => a.title.localeCompare(b.title, "en"));
  if (by === "antiguos") return list.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function CategoryPage({ id }: { id: string }) {
  const s = useStore();
  const cat = categoryById(s, id);
  const [f, setF] = useState<ListFilters>(() => getFilters(id));
  const set = (patch: Partial<ListFilters>) => {
    saveFilters(id, patch);
    setF((x) => ({ ...x, ...patch }));
  };
  const [sheet, setSheet] = useState<null | "filtros" | "subs" | "compartir">(null);
  const [open, setOpen] = useState<string | null>(null);

  const all = useMemo(
    () => s.items.filter((i) => (id === INBOX_ID ? i.categoryId === INBOX_ID || i.status === "revisar" : i.categoryId === id)),
    [s.items, id],
  );
  const bySub = f.sub ? all.filter((i) => i.subcategory === f.sub) : all;
  const byPlace = filterByPlace(bySub, f.place);
  const byStatus = f.status === "todos" ? byPlace : byPlace.filter((i) => i.done === (f.status === "hecho"));
  const sorted = sortItems(byStatus, f.sort);
  const items = cat.view === "destinos" ? groupItems(sorted).flatMap(([, l]) => l) : sorted;
  setBrowse(id, items.map((i) => i.id));

  const withPins = useMemo(() => items.filter(hasPin), [items]);
  const canMap = hasOwnMap(cat.id) && all.some(hasPin);
  const mode = canMap ? f.mode : "lista";
  const words = doneWords(cat);
  const count = (x: string) => all.filter((i) => i.subcategory === x).length;
  const subs = cat.subcategories.filter((x) => count(x) > 0 || f.sub === x);
  const active = (f.place.length > 0 ? 1 : 0) + (f.status !== "todos" ? 1 : 0) + (f.sort !== "recientes" ? 1 : 0);
  const current = open ? withPins.find((i) => i.id === open) : undefined;

  return (
    <div className="page catpage">
      <a className="back" href={href({ name: "home" })}>
        <Icon name="back" size={16} /> Home
      </a>
      <header className="chead" style={{ "--cat": `var(--c-${cat.color}-i)`, "--cat-bg": `var(--c-${cat.color})` } as React.CSSProperties}>
        <CatIcon id={cat.id} className="big" />
        <span className="tile-ico"><CatIcon id={cat.id} /></span>
        <div>
          <h1>{cat.name}</h1>
          <p>{all.length === 1 ? "1 saved" : `${all.length} saved`} · {cat.hint}</p>
        </div>
      </header>

      <div className="toolbar">
        {cat.id !== INBOX_ID && (
          <div className="tabs" role="tablist" aria-label="Subcategories">
            <button role="tab" aria-selected={f.sub === null} className={f.sub === null ? "on" : ""} onClick={() => set({ sub: null })}>
              All <small>{all.length}</small>
            </button>
            {subs.map((x) => (
              <button key={x} role="tab" aria-selected={f.sub === x} className={f.sub === x ? "on" : ""} onClick={() => set({ sub: f.sub === x ? null : x })}>
                {x} <small>{count(x)}</small>
              </button>
            ))}
          </div>
        )}
        <div className="toolbar-row">
          <span className="muted small">
            {items.length === all.length ? `${items.length} ${items.length === 1 ? "card" : "cards"}` : `${items.length} of ${all.length}`}
          </span>
          <div className="toolbar-actions">
            {canMap && (
              <div className="seg" role="group" aria-label="View mode">
                <button className={mode === "lista" ? "on" : ""} aria-pressed={mode === "lista"} onClick={() => set({ mode: "lista" })}>
                  <Icon name="list" size={16} /> List
                </button>
                <button className={mode === "mapa" ? "on" : ""} aria-pressed={mode === "mapa"} onClick={() => set({ mode: "mapa" })}>
                  <Icon name="map" size={16} /> Map
                </button>
              </div>
            )}
            {cat.id !== INBOX_ID && (
              <button className="toolbtn" onClick={() => setSheet("compartir")} aria-label="Share this list">
                <Icon name="share" size={16} />
              </button>
            )}
            <button className={`toolbtn ${active ? "on" : ""}`} onClick={() => setSheet("filtros")}>
              <Icon name="filter" size={16} /> Filters{active > 0 && <i>{active}</i>}
            </button>
          </div>
        </div>
        {active > 0 && (
          <div className="pills">
            {f.status !== "todos" && (
              <button className="pill-x" onClick={() => set({ status: "todos" })}>
                {f.status === "hecho" ? words.done : words.todo} <Icon name="close" size={12} />
              </button>
            )}
            {f.place.length > 0 && (
              <button className="pill-x" onClick={() => set({ place: [] })}>
                <Icon name="pin" size={12} /> {f.place[f.place.length - 1]} <Icon name="close" size={12} />
              </button>
            )}
            {f.sort !== "recientes" && (
              <button className="pill-x" onClick={() => set({ sort: "recientes" })}>
                {SORTS.find((x) => x.id === f.sort)?.label} <Icon name="close" size={12} />
              </button>
            )}
          </div>
        )}
      </div>

      {mode === "mapa" ? (
        <div className="mapwrap">
          <PinMap items={withPins} viewKey={`c:${id}`} sub={f.sub} openId={open} onOpen={setOpen} className="bigmap catmap" />
          {current && <MiniCard it={current} onClose={() => setOpen(null)} fromMap={false} />}
          {withPins.length < items.length && (
            <p className="map-note">{items.length - withPins.length} without coordinates hidden from map</p>
          )}
        </div>
      ) : items.length === 0 ? (
        <div className="empty">
          <CatIcon id={cat.id} />
          <p>{all.length ? "Nothing matches these filters." : "Nothing saved here yet. Save a TikTok or any link using +."}</p>
          {all.length > 0 && <button className="linkbtn" onClick={() => set({ ...NO_FILTERS, mode: f.mode })}>Clear filters</button>}
        </div>
      ) : (
        <Body key={`${f.sub}|${f.status}|${f.sort}|${f.place.join("/")}`} cat={cat} items={items} />
      )}

      {sheet === "filtros" && (
        <Sheet title="Filter & sort" onClose={() => setSheet(null)}>
          <div className="field">
            <span className="field-t">Status</span>
            <div className="seg wide">
              {(["todos", "pendiente", "hecho"] as StatusFilter[]).map((st) => (
                <button key={st} className={f.status === st ? "on" : ""} aria-pressed={f.status === st} onClick={() => set({ status: st })}>
                  {st === "todos" ? "All" : st === "pendiente" ? words.todo : words.done}
                </button>
              ))}
            </div>
          </div>
          <div className="field">
            <span className="field-t">Sort by</span>
            <div className="seg wide">
              {SORTS.map((x) => (
                <button key={x.id} className={f.sort === x.id ? "on" : ""} aria-pressed={f.sort === x.id} onClick={() => set({ sort: x.id })}>
                  {x.label}
                </button>
              ))}
            </div>
          </div>
          {bySub.some((i) => i.place) && (
            <div className="field">
              <span className="field-t">Location</span>
              <PlaceBar items={bySub} prefix={f.place} onChange={(p) => set({ place: p })} />
            </div>
          )}
          {cat.id !== INBOX_ID && (
            <button className="linkbtn" onClick={() => setSheet("subs")}>
              <Icon name="edit" size={14} /> Edit subcategories
            </button>
          )}
        </Sheet>
      )}
      {sheet === "compartir" && (
        <Sheet title="Share list" onClose={() => setSheet(null)}>
          <ShareSheet cat={cat} subsInUse={[...new Set(all.map((i) => i.subcategory).filter((x): x is string => !!x))]} />
        </Sheet>
      )}
      {sheet === "subs" && (
        <Sheet title={`${cat.name} subcategories`} onClose={() => setSheet(null)}>
          <SubcategoryEditor cat={cat} count={count} />
        </Sheet>
      )}
    </div>
  );
}

function SubcategoryEditor({ cat, count }: { cat: Category; count: (s: string) => number }) {
  const [draft, setDraft] = useState("");
  return (
    <div className="subedit">
      {cat.subcategories.map((x) => (
        <div key={x} className="subedit-row">
          <input id={`sub-${cat.id}-${x}`} defaultValue={x} aria-label={`Name for ${x}`} onBlur={(e) => renameSubcategory(cat.id, x, e.target.value)} />
          <small>{count(x)}</small>
          <button className="linkbtn danger" onClick={() => deleteSubcategory(cat.id, x)} aria-label={`Delete ${x}`}>
            Delete
          </button>
        </div>
      ))}
      <form
        className="subedit-row"
        onSubmit={(e) => {
          e.preventDefault();
          addSubcategory(cat.id, draft);
          setDraft("");
        }}
      >
        <input id={`sub-new-${cat.id}`} placeholder="New subcategory" value={draft} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn small" type="submit">
          Add
        </button>
      </form>
      <p className="muted small">Deleting a subcategory keeps its cards inside {cat.name} without a subcategory.</p>
    </div>
  );
}

function Body({ cat, items }: { cat: Category; items: Item[] }) {
  if (cat.view === "restaurantes") return <Places cat={cat} items={items} />;
  if (cat.id === INBOX_ID) return <List cat={cat} items={items} />;
  if (cat.view === "destinos") return <Trips cat={cat} items={items} />;
  return <Mood cat={cat} items={items} />;
}

function Trips({ cat, items }: { cat: Category; items: Item[] }) {
  const s = useStore();
  const groups = groupItems(items);
  const [editing, setEditing] = useState<string | null>(null);
  const mine = s.items.filter((i) => i.categoryId === cat.id);
  return (
    <div className="stack">
      {groups.map(([name, list]) => (
        <section key={name} className="tgroup">
          <div className="tgroup-head">
            <h2>{name}</h2>
            <small>{list.length}</small>
            <button className="linkbtn" onClick={() => setEditing(name)} aria-label={name === NO_GROUP ? "Group these cards" : `Edit group ${name}`}>
              <Icon name="edit" size={14} /> {name === NO_GROUP ? "Group" : "Edit"}
            </button>
          </div>
          <Mood cat={cat} items={list} />
        </section>
      ))}
      {editing && (
        <Sheet title={editing === NO_GROUP ? NO_GROUP : "Trip group"} onClose={() => setEditing(null)}>
          <GroupEditor name={editing} items={mine} onRenamed={setEditing} onDeleted={() => setEditing(null)} />
        </Sheet>
      )}
    </div>
  );
}

function GroupEditor({ name, items, onRenamed, onDeleted }: { name: string; items: Item[]; onRenamed: (n: string) => void; onDeleted: () => void }) {
  const loose = name === NO_GROUP;
  const [draft, setDraft] = useState(loose ? "" : name);
  const [confirm, setConfirm] = useState(false);
  const inGroup = groupItems(items).find(([n]) => n === name)?.[1] ?? [];
  const others = items.filter((i) => !inGroup.includes(i));
  const names = groupNames(items);
  const options = [...names.map((g) => ({ value: g, label: g })), { value: NO_GROUP, label: NO_GROUP }];
  const targets = names.filter((g) => g !== name);
  const rename = () => {
    const to = draft.trim();
    if (loose || !to || to === name || to === NO_GROUP) return;
    renameGroup(items, name, to);
    onRenamed(to);
  };
  const mergeInto = (to: string) => {
    if (!to) return;
    renameGroup(items, name, to);
    onRenamed(to);
  };
  return (
    <div className="subedit">
      {!loose && (
        <form className="subedit-row" onSubmit={(e) => { e.preventDefault(); rename(); }}>
          <input id="g-name" aria-label="Group name" value={draft} maxLength={40} onChange={(e) => setDraft(e.target.value)} onBlur={rename} />
          <button className="btn small" type="submit" disabled={!draft.trim() || draft.trim() === name}>Rename</button>
        </form>
      )}
      {loose && <p className="muted small">Cards not yet assigned to a trip group appear here. Pick or create a group for each card.</p>}
      <span className="field-t">Cards in this group</span>
      {inGroup.length === 0 && <p className="muted small">{loose ? "All cards are already grouped." : "This group is now empty."}</p>}
      {inGroup.map((it) => (
        <div key={it.id} className="group-row">
          <span>{it.title}</span>
          <SelectWithNew
            id={`g-${it.id}`}
            value={name}
            options={options}
            newLabel="+ New group…"
            placeholder="Group name"
            onPick={(v) => moveToGroup(it, v)}
            onCreate={(v) => moveToGroup(it, v)}
          />
        </div>
      ))}
      {!loose && others.length > 0 && (
        <>
          <span className="field-t">Add another card</span>
          <select id="g-add" value="" onChange={(e) => { const it = others.find((x) => x.id === e.target.value); if (it) moveToGroup(it, name); }}>
            <option value="">Choose a card…</option>
            {others.map((it) => <option key={it.id} value={it.id}>{it.title}{it.details.grupo ? ` (${it.details.grupo})` : ""}</option>)}
          </select>
        </>
      )}
      {!loose && targets.length > 0 && inGroup.length > 0 && (
        <>
          <span className="field-t">Merge into another group</span>
          <select id="g-merge" value="" onChange={(e) => mergeInto(e.target.value)}>
            <option value="">Move all cards to…</option>
            {targets.map((g) => <option key={g} value={g}>{g}</option>)}
          </select>
        </>
      )}
      {!loose && (
        confirm ? (
          <div className="subedit-row">
            <span className="small">Delete «{name}»? Cards move back to {NO_GROUP}.</span>
            <button className="btn small danger" onClick={() => { deleteGroup(items, name); onDeleted(); }}>Delete</button>
            <button className="btn small" onClick={() => setConfirm(false)}>Cancel</button>
          </div>
        ) : (
          <button className="linkbtn danger" onClick={() => setConfirm(true)}>Delete group</button>
        )
      )}
      <p className="muted small">New cards arrive in {NO_GROUP} until you organize them.</p>
    </div>
  );
}

function Mood({ cat, items }: { cat: Category; items: Item[] }) {
  const words = doneWords(cat);
  return (
    <div className="mood">
      {items.map((it, i) => (
        <a key={it.id} className={it.done ? "is-done" : ""} href={href({ name: "item", id: it.id })} style={stagger(i)}>
          <Thumb item={it} color={cat.color} />
          {it.done && <i className="badge"><Icon name="check" size={12} /> {words.done}</i>}
          {!it.done && it.details.price && cat.view === "escaparate" && <i className="price">{it.details.price}</i>}
          <span>
            <b>{it.title}</b>
            {(it.subcategory || shortPlace(it)) && <small>{[it.subcategory, shortPlace(it)].filter(Boolean).join(" · ")}</small>}
          </span>
        </a>
      ))}
    </div>
  );
}

function Row({ it, cat, sub, i }: { it: Item; cat: Category; sub: string; i: number }) {
  return (
    <a className="card-h" href={href({ name: "item", id: it.id })} style={stagger(i)}>
      <Thumb item={it} color={cat.color} className="card-h-th" />
      <div>
        {sub && <span className="kicker">{sub}</span>}
        <h3>{it.title}</h3>
        {it.summary && <p className="clamp">{it.summary}</p>}
        {isPending(it.status) && <span className="pill wait">Pending</span>}
        {it.status === "elegir" && <span className="pill todo">Choose photos</span>}
      </div>
    </a>
  );
}

function List({ cat, items }: { cat: Category; items: Item[] }) {
  return (
    <div className="stack">
      {items.map((it, i) => (
        <Row key={it.id} i={i} it={it} cat={cat} sub={[it.subcategory, shortPlace(it)].filter(Boolean).join(" · ") || (it.author ? `@${it.author}` : "")} />
      ))}
    </div>
  );
}

function Places({ cat, items }: { cat: Category; items: Item[] }) {
  const words = doneWords(cat);
  return (
    <div className="stack">
      {items.map((it, i) => {
        const d = it.details;
        const maps = mapsLink(it);
        return (
          <div key={it.id} className={`pcard ${it.done ? "is-done" : ""}`} style={stagger(i)}>
            <a className="pcard-main" href={href({ name: "item", id: it.id })}>
              <Thumb item={it} color={cat.color} className="pcard-th" />
              <div>
                <span className="kicker">{[it.subcategory, shortPlace(it)].filter(Boolean).join(" · ")}</span>
                <h3>{it.title}</h3>
                <div className="meta">
                  {d.cuisine && <span>{d.cuisine}</span>}
                  {d.price && <span>{d.price}</span>}
                  {it.done ? (
                    <span className="ok"><Icon name="check" size={12} /> {words.done}{d.rating ? ` · ${d.rating}/5` : ""}</span>
                  ) : (
                    <span className="todo">{words.todo}</span>
                  )}
                </div>
                {d.dishes && d.dishes.length > 0 && <p className="dish-line">{d.dishes.slice(0, 3).join(" · ")}</p>}
              </div>
            </a>
            {maps && (
              <a className="pcard-maps" href={maps} target="_blank" rel="noreferrer" aria-label={`Open ${it.title} in Google Maps`}>
                <Icon name="pin" size={18} />
                <span>Maps</span>
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
