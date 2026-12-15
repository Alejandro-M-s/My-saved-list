import { useState } from "react";
import { CATEGORY_COLORS, VIEW_CHOICES } from "../data/taxonomy";
import type { Category, ViewKind } from "../data/types";
import { CatIcon, Icon } from "../icons";
import { href } from "../lib/router";
import { addCategory, categoriesOf, deleteCategory, moveCategory, resetCategories, updateCategory, useStore } from "../lib/store";

function Swatches({ value, onPick, label }: { value: string; onPick: (color: string) => void; label: string }) {
  return (
    <div className="swatches" role="radiogroup" aria-label={label}>
      {CATEGORY_COLORS.map((k) => (
        <button
          key={k}
          type="button"
          role="radio"
          aria-checked={value === k}
          aria-label={k}
          className={`swatch${value === k ? " on" : ""}`}
          style={{ background: `var(--c-${k})`, color: `var(--c-${k}-i)` }}
          onClick={() => onPick(k)}
        />
      ))}
    </div>
  );
}

function StyleSelect({ id, value, onPick }: { id: string; value: ViewKind; onPick: (v: ViewKind) => void }) {
  // Built-in categories can carry a style that isn't in the list (e.g. recipes): keep it selectable.
  const known = VIEW_CHOICES.some((c) => c.id === value);
  return (
    <>
      <select id={id} value={value} onChange={(e) => onPick(e.target.value as ViewKind)}>
        {!known && <option value={value}>Current style</option>}
        {VIEW_CHOICES.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <small className="muted">{VIEW_CHOICES.find((c) => c.id === value)?.hint ?? "Keeps its current look"}</small>
    </>
  );
}

function CategoryRow({ cat, index, total, count }: { cat: Category; index: number; total: number; count: number }) {
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="edit catrow" style={{ "--cat": `var(--c-${cat.color}-i)`, "--cat-bg": `var(--c-${cat.color})` } as React.CSSProperties}>
      <div className="catrow-head">
        <span className="tile-ico">
          <CatIcon id={cat.id} />
        </span>
        <button className="catrow-name" onClick={() => setOpen(!open)} aria-expanded={open}>
          <b>{cat.name}</b>
          <small className="muted">{count === 1 ? "1 saved" : `${count} saved`}</small>
        </button>
        <button className="iconbtn" disabled={index === 0} onClick={() => moveCategory(cat.id, -1)} aria-label={`Move ${cat.name} up`}>
          <span aria-hidden="true">↑</span>
        </button>
        <button className="iconbtn" disabled={index === total - 1} onClick={() => moveCategory(cat.id, 1)} aria-label={`Move ${cat.name} down`}>
          <span aria-hidden="true">↓</span>
        </button>
      </div>
      {open && (
        <div className="catrow-body">
          <label htmlFor={`cn-${cat.id}`}>Name</label>
          <input id={`cn-${cat.id}`} defaultValue={cat.name} maxLength={40} onBlur={(e) => updateCategory(cat.id, { name: e.target.value })} />
          <label>Color</label>
          <Swatches value={cat.color} onPick={(color) => updateCategory(cat.id, { color })} label={`Color for ${cat.name}`} />
          <label htmlFor={`cv-${cat.id}`}>How it looks</label>
          <StyleSelect id={`cv-${cat.id}`} value={cat.view} onPick={(view) => updateCategory(cat.id, { view })} />
          {confirm ? (
            <div className="btns">
              <button
                className="btn danger"
                onClick={() => {
                  deleteCategory(cat.id);
                  setConfirm(false);
                }}
              >
                {count > 0 ? `Delete (${count} → Inbox)` : "Delete"}
              </button>
              <button className="btn" onClick={() => setConfirm(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button className="linkbtn danger" onClick={() => setConfirm(true)}>
              Delete category
            </button>
          )}
          {confirm && count > 0 && <p className="small muted">Nothing is lost: its {count === 1 ? "card goes" : "cards go"} back to the Inbox.</p>}
        </div>
      )}
    </div>
  );
}

export function CategoriesPage() {
  const s = useStore();
  const cats = categoriesOf(s);
  const [name, setName] = useState("");
  const [color, setColor] = useState("ideas");
  const [view, setView] = useState<ViewKind>("lista");
  const [msg, setMsg] = useState("");
  const countOf = (id: string) => s.items.filter((i) => i.categoryId === id).length;

  const create = (e: React.FormEvent) => {
    e.preventDefault();
    const id = addCategory(name, { color, view });
    if (!id) return;
    setName("");
    setMsg("Category added");
    setTimeout(() => setMsg(""), 2000);
  };

  return (
    <div className="page">
      <a className="back" href={href({ name: "home" })}>
        <Icon name="back" size={16} /> Home
      </a>
      <header className="hello">
        <span className="eyebrow">Categories</span>
        <h1>Your lists</h1>
        <p className="muted">Rename them, change how they look, reorder them, or make your own. Tap a category to edit it.</p>
      </header>

      <form className="edit" onSubmit={create}>
        <h2 className="section-t">New category</h2>
        <label htmlFor="new-cat-name">Name</label>
        <input id="new-cat-name" value={name} maxLength={40} placeholder="Gym ideas, Books, Date night…" onChange={(e) => setName(e.target.value)} />
        <label>Color</label>
        <Swatches value={color} onPick={setColor} label="Color for the new category" />
        <label htmlFor="new-cat-view">How it looks</label>
        <StyleSelect id="new-cat-view" value={view} onPick={setView} />
        <button className="btn pri" type="submit" disabled={!name.trim()}>
          Add category
        </button>
        {msg && (
          <p className="small muted" role="status">
            {msg}
          </p>
        )}
      </form>

      <section className="stack">
        <h2 className="section-t">All categories</h2>
        {cats.map((c, i) => (
          <CategoryRow key={c.id} cat={c} index={i} total={cats.length} count={countOf(c.id)} />
        ))}
      </section>

      <button
        className="linkbtn"
        onClick={() => {
          resetCategories();
          setMsg("Built-in categories restored");
          setTimeout(() => setMsg(""), 2000);
        }}
      >
        Restore built-in categories
      </button>
    </div>
  );
}
