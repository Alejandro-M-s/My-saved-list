import { CatIcon, Icon } from "./icons";
import type React from "react";
import { useEffect, useState } from "react";
import type { Category, Item } from "./data/types";
import { nextPlaceLevel } from "./lib/places";
import { href } from "./lib/router";

/** Card thumbnail with category-colored gradient fallback. */
export function Thumb({ item, color, className = "" }: { item: Item; color: string; className?: string }) {
  const [broken, setBroken] = useState<string | null>(null);
  if (item.thumbnail && broken !== item.thumbnail)
    return <img className={`thumb ${className}`} src={item.thumbnail} alt="" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(item.thumbnail ?? null)} />;
  return (
    <div className={`thumb ${className}`} style={{ background: `var(--c-${color})`, color: `var(--c-${color}-i)` }}>
      <CatIcon id={item.categoryId} />
    </div>
  );
}

export function CatTag({ cat, sub }: { cat: Category; sub?: string }) {
  return (
    <span className="tag" style={{ background: `var(--c-${cat.color})`, color: `var(--c-${cat.color}-i)` }}>
      <CatIcon id={cat.id} />
      {cat.name}
      {sub ? <span className="tag-sub">{"\u00a0· "}{sub}</span> : null}
    </span>
  );
}

/** Hierarchical location breadcrumbs and next-level chips. */
export function PlaceBar({ items, prefix, onChange }: { items: Item[]; prefix: string[]; onChange: (p: string[]) => void }) {
  const next = nextPlaceLevel(items, prefix);
  if (prefix.length === 0 && next.length === 0) return null;
  return (
    <div className="placebar">
      <div className="crumbs">
        <button className={prefix.length === 0 ? "on" : ""} onClick={() => onChange([])}>
          All
        </button>
        {prefix.map((p, i) => (
          <span key={i} className="crumb">
            <i aria-hidden="true">›</i>
            <button className={i === prefix.length - 1 ? "on" : ""} onClick={() => onChange(prefix.slice(0, i + 1))}>
              {p}
            </button>
          </span>
        ))}
      </div>
      {next.length > 0 && (
        <div className="chips">
          {next.map((n) => (
            <button key={n.name} className="chip" onClick={() => onChange([...prefix, n.name])}>
              {n.name} <small>{n.count}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function TabBar({ current }: { current: string }) {
  const tab = (name: string, label: string, to: string, icon: string) => (
    <a className={current === name ? "on" : ""} href={to} aria-current={current === name ? "page" : undefined}>
      <Icon name={icon} size={22} />
      <span>{label}</span>
    </a>
  );
  return (
    <nav className="tabbar">
      {tab("home", "Home", href({ name: "home" }), "home")}
      {tab("map", "Map", href({ name: "map" }), "map")}
      <a className="plus" href={href({ name: "add" })} aria-label="Save a link">
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M12 5v14 M5 12h14" /></svg>
      </a>
      {tab("search", "Search", href({ name: "search" }), "search")}
      {tab("settings", "Settings", href({ name: "settings" }), "user")}
    </nav>
  );
}

/** Bottom sheet modal. Closes on backdrop click or Escape. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const [leaving, setLeaving] = useState(false);
  const close = () => {
    setLeaving(true);
    setTimeout(onClose, 180);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    document.body.classList.add("noscroll");
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.classList.remove("noscroll");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={`backdrop ${leaving ? "out" : ""}`} onClick={close}>
      <div className={`sheet ${leaving ? "out" : ""}`} role="dialog" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h2>{title}</h2>
          <button className="iconbtn" onClick={close} aria-label="Close">
            <Icon name="close" size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Stagger animation delay for list/grid items. */
export function stagger(i: number): React.CSSProperties {
  return { "--d": `${Math.min(i, 12) * 28}ms` } as React.CSSProperties;
}

const NEW_OPTION = "__nueva__";

/** Select input with an inline "+ New..." option. */
export function SelectWithNew({
  id,
  value,
  options,
  newLabel,
  placeholder,
  onPick,
  onCreate,
}: {
  id: string;
  value: string;
  options: { value: string; label: string }[];
  newLabel: string;
  placeholder: string;
  onPick: (value: string) => void;
  onCreate: (name: string) => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const close = () => {
    setAdding(false);
    setDraft("");
  };
  if (adding) {
    return (
      <form
        className="subedit-row"
        onSubmit={(e) => {
          e.preventDefault();
          const n = draft.trim();
          if (n) onCreate(n);
          close();
        }}
      >
        <input id={id} autoFocus placeholder={placeholder} value={draft} maxLength={40} onChange={(e) => setDraft(e.target.value)} />
        <button className="btn small pri" type="submit" disabled={!draft.trim()}>Add</button>
        <button className="linkbtn" type="button" onClick={close}>Cancel</button>
      </form>
    );
  }
  return (
    <select id={id} value={value} onChange={(e) => (e.target.value === NEW_OPTION ? setAdding(true) : onPick(e.target.value))}>
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      <option value={NEW_OPTION}>{newLabel}</option>
    </select>
  );
}
