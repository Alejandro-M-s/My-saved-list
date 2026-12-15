import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { CatTag, Thumb } from "./components";
import type { Category, Item } from "./data/types";
import { CUSTOM_PATH, Icon, PATHS } from "./icons";
import { addBasemap } from "./lib/basemap";
import { mapView, openedFromMap, saveMapView } from "./lib/mapview";
import { mapsLink, shortPlace } from "./lib/places";
import { href } from "./lib/router";
import { categoryById, useStore } from "./lib/store";

const ZOOM_NAMES = 15;

function pinIcon(cat: Category, done: boolean, on: boolean) {
  const d = PATHS[cat.id] ?? CUSTOM_PATH;
  return L.divIcon({
    className: "mpin",
    html: `<span class="${on ? "on" : ""}" style="--pin:var(--c-${cat.color}-i);${done ? "opacity:.6" : ""}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

export function PinMap(props: {
  items: Item[];
  viewKey?: string;
  sub?: string | null;
  openId?: string | null;
  onOpen?: (id: string | null) => void;
  className?: string;
  zoom?: number;
  names?: boolean;
}) {
  const { items, viewKey, sub = null, openId = null, onOpen, className = "", zoom = 15, names: alwaysNames } = props;
  const s = useStore();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const layer = useRef<L.LayerGroup | null>(null);
  const fitted = useRef("");
  const restored = useRef(viewKey ? mapView(viewKey) : null);
  const skipFit = useRef(false);
  const now = useRef({ sub, openId, onOpen });
  now.current = { sub, openId, onOpen };

  const save = () => {
    const m = map.current;
    if (!m || !viewKey || now.current.openId) return;
    const c = m.getCenter();
    saveMapView(viewKey, { lat: c.lat, lng: c.lng, zoom: m.getZoom(), sub: now.current.sub });
  };

  useEffect(() => {
    if (!el.current || map.current) return;
    const r = restored.current;
    fitted.current = "";
    skipFit.current = !!r;
    const m = L.map(el.current, { zoomControl: false }).setView(r ? [r.lat, r.lng] : [40.4168, -3.7038], r ? r.zoom : 12);
    map.current = m;
    void addBasemap(m, L);
    layer.current = L.layerGroup().addTo(m);
    m.on("click", () => now.current.onOpen?.(null));
    const names = () => el.current?.classList.toggle("names", !!alwaysNames || m.getZoom() >= ZOOM_NAMES);
    names();
    m.on("zoomend", names);
    m.on("moveend", save);
    return () => {
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const m = map.current;
    const lg = layer.current;
    if (!m || !lg) return;
    lg.clearLayers();
    for (const it of items) {
      const cat = categoryById(s, it.categoryId);
      L.marker([it.place!.lat!, it.place!.lng!], { icon: pinIcon(cat, it.done, it.id === openId), title: it.title, zIndexOffset: it.id === openId ? 1000 : 0 })
        .bindTooltip(it.title, { permanent: true, direction: "bottom", offset: [0, 14], className: "mlabel" })
        .addTo(lg)
        .on("click", (e) => {
          L.DomEvent.stopPropagation(e);
          if (!now.current.onOpen) return;
          now.current.onOpen(it.id);
          m.panTo([it.place!.lat!, it.place!.lng!], { animate: true });
        });
    }
    const key = items.map((i) => i.id).join(",");
    if (key === fitted.current) return;
    fitted.current = key;
    if (skipFit.current) {
      skipFit.current = false;
      return;
    }
    if (items.length === 1) m.setView([items[0].place!.lat!, items[0].place!.lng!], zoom);
    else if (items.length > 1) m.fitBounds(L.latLngBounds(items.map((p) => [p.place!.lat!, p.place!.lng!])), { padding: [40, 40], maxZoom: 15 });
  }, [items, openId, s, zoom]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(save, [sub, openId]);

  const locate = () =>
    navigator.geolocation?.getCurrentPosition(
      (p) => map.current?.setView([p.coords.latitude, p.coords.longitude], 15),
      () => undefined,
      { enableHighAccuracy: true, timeout: 8000 },
    );

  return (
    <>
      <div ref={el} className={`map ${className}`} />
      <button className="locate" onClick={locate} aria-label="Center on my location">
        <Icon name="locate" />
      </button>
    </>
  );
}

export function MiniCard({ it, onClose, fromMap = true }: { it: Item; onClose: () => void; fromMap?: boolean }) {
  const s = useStore();
  const cat = categoryById(s, it.categoryId);
  const d = it.details;
  const facts = [d.cuisine, d.price, d.rating ? `${d.rating} / 5` : undefined, it.done ? "Visited" : undefined].filter(Boolean);
  const tags = (d.dishes?.length ? d.dishes : it.tags).slice(0, 3);
  const maps = mapsLink(it);
  return (
    <article className="minicard" role="dialog" aria-label={it.title} key={it.id}>
      <button className="minicard-x" onClick={onClose} aria-label="Close"><Icon name="close" size={16} /></button>
      <div className="minicard-top">
        <Thumb item={it} color={cat.color} className="minicard-th" />
        <div>
          <CatTag cat={cat} sub={it.subcategory} />
          <h2>{it.title}</h2>
          {shortPlace(it) && <p className="muted small">{shortPlace(it)}</p>}
        </div>
      </div>
      {(facts.length > 0 || tags.length > 0) && (
        <div className="facts">
          {facts.map((f) => <span key={f}>{f}</span>)}
          {tags.map((t) => <span key={t} className="soft">{t}</span>)}
        </div>
      )}
      <div className="btns">
        <a className="btn pri" href={href({ name: "item", id: it.id })} onClick={() => openedFromMap(fromMap ? it.id : null)}>Open card</a>
        {maps && (
          <a className="btn" href={maps} target="_blank" rel="noreferrer">
            <Icon name="pin" size={16} /> Google Maps
          </a>
        )}
      </div>
    </article>
  );
}
