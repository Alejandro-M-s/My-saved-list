import { useEffect, useMemo, useState } from "react";
import { MiniCard, PinMap } from "../PinMap";
import { mapView } from "../lib/mapview";
import { onGeneralMap } from "../lib/places";
import { categoriesOf, categoryById, useStore } from "../lib/store";

const KEY = "guardados.mapa.v1";
const INITIAL = ["restaurantes", "cafes-bares"];

function readCats(): string[] | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return Array.isArray(v) ? v : null;
  } catch {
    return null;
  }
}

export function MapPage() {
  const s = useStore();
  const cats = categoriesOf(s);
  const withPins = useMemo(() => s.items.filter(onGeneralMap), [s.items]);
  const catsWithPins = cats.filter((c) => withPins.some((i) => i.categoryId === c.id));

  const [picked, setPicked] = useState<string[]>(() => readCats() ?? INITIAL);
  const [sub, setSub] = useState<string | null>(() => mapView("mapa")?.sub ?? null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(picked));
    } catch {
      // Ignore storage restrictions.
    }
  }, [picked]);

  const active = picked.filter((id) => catsWithPins.some((c) => c.id === id));
  const single = active.length === 1 ? categoryById(s, active[0]) : null;
  const subs = single ? single.subcategories.filter((x) => withPins.some((i) => i.categoryId === single.id && i.subcategory === x)) : [];
  const shown = useMemo(
    () => withPins.filter((i) => picked.includes(i.categoryId) && (!single || !sub || i.subcategory === sub)),
    [withPins, picked, single, sub],
  );
  const current = open ? shown.find((i) => i.id === open) : undefined;

  const toggle = (id: string) => {
    setSub(null);
    setOpen(null);
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  return (
    <div className="page mappage">
      <header className="hello">
        <span className="eyebrow">Map</span>
        <h1>Your places</h1>
      </header>

      {catsWithPins.length === 0 ? (
        <p className="empty">No places with coordinates yet. Save and enrich a restaurant, café, or travel spot to pin it here.</p>
      ) : (
        <>
          <div className="chips" role="group" aria-label="Categories">
            {catsWithPins.map((c) => {
              const n = withPins.filter((i) => i.categoryId === c.id).length;
              const on = picked.includes(c.id);
              return (
                <button key={c.id} className={`chip mchip ${on ? "on" : ""}`} aria-pressed={on} onClick={() => toggle(c.id)} style={{ "--pin": `var(--c-${c.color}-i)` } as React.CSSProperties}>
                  <i />
                  {c.name} <small>{n}</small>
                </button>
              );
            })}
          </div>
          {subs.length > 0 && (
            <div className="chips" role="group" aria-label="Subcategories">
              <button className={`chip ${!sub ? "on" : ""}`} onClick={() => setSub(null)}>All</button>
              {subs.map((x) => (
                <button key={x} className={`chip ${sub === x ? "on" : ""}`} onClick={() => { setSub(x); setOpen(null); }}>
                  {x}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {catsWithPins.length > 0 && active.length === 0 && <p className="muted small">Select a category to show its pins.</p>}
      <div className="mapwrap">
        <PinMap items={shown} viewKey="mapa" sub={sub} openId={open} onOpen={setOpen} className="bigmap" />
        {current && <MiniCard it={current} onClose={() => setOpen(null)} />}
      </div>
    </div>
  );
}
