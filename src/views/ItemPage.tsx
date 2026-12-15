import { forwardRef, useEffect, useRef, useState } from "react";
import { CatTag, SelectWithNew, Thumb } from "../components";
import { PinMap } from "../PinMap";
import { directionsLink, hasOwnMap, isGoogleMaps, mapsLink } from "../lib/places";
import { doneWords } from "./CategoryPage";
import { CatIcon, Icon } from "../icons";
import { INBOX_ID, isProductCategory } from "../data/taxonomy";
import type { CarouselKind, Category, Item, Photo } from "../data/types";
import { browseList, browseOrigin, keepSorting, setSlide, takeSlide, takeSorting } from "../lib/browse";
import { shareFlashcard } from "../lib/flashcard";
import { cameFromMap } from "../lib/mapview";
import { productName, safeLink, whereToBuy } from "../lib/product";
import { groupNames, groupOf, moveToGroup, NO_GROUP } from "../lib/groups";
import { go, href } from "../lib/router";
import { hasAiConfigured } from "../lib/ai";
import { compressImageDataUrl, extractVideoFrames } from "../lib/mediaLocal";
import { addCategory, addSubcategory, categoriesOf, categoryById, enrichItem, finishCarousel, removeItem, rereadItem, updateItem, useStore } from "../lib/store";
import { isTikTok, resolveVideoId } from "../lib/tiktok";

const unsorted = (i: Item) => i.categoryId === INBOX_ID || i.status === "revisar";

export function ItemPage({ id }: { id: string }) {
  const s = useStore();
  const it = s.items.find((i) => i.id === id);
  const [origin] = useState(() => browseOrigin(id) ?? (it && unsorted(it) ? INBOX_ID : it?.categoryId ?? INBOX_ID));
  const [msg, setMsg] = useState("");
  const [menu, setMenu] = useState(false);
  const [editing, setEditing] = useState(() => takeSorting());
  const [asking, setAsking] = useState(false);
  const [pickOpen, setPicking] = useState(false);
  const [askOpen, setAskOpen] = useState<false | "pedir" | "releer">(false);
  const [slideIn] = useState(takeSlide);
  const editRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);

  if (!it) {
    return (
      <div className="page">
        <a className="back" href={href({ name: "home" })}><Icon name="back" size={16} /> Home</a>
        <p className="empty">This card no longer exists.</p>
      </div>
    );
  }
  const cat = categoryById(s, it.categoryId);
  const choosing = it.status === "elegir" && !!it.photos;
  const picking = pickOpen || choosing;
  const d = it.details;
  const hasMap = it.place?.lat != null && it.place?.lng != null;
  const isFood = cat.view === "restaurantes";
  const isProduct = isProductCategory(cat);

  const backCat = categoryById(s, origin);
  const sorting = origin === INBOX_ID;
  const keep = (x: Item | undefined) => !!x && (x.id === it.id || !sorting || unsorted(x));
  const byId = new Map(s.items.map((i) => [i.id, i]));
  const ids =
    browseList(origin)?.filter((x) => keep(byId.get(x))) ??
    s.items
      .filter((i) => (sorting ? keep(i) : i.categoryId === origin))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((i) => i.id);
  const pos = ids.indexOf(it.id);
  const prev = pos > 0 ? ids[pos - 1] : null;
  const next = pos >= 0 && pos < ids.length - 1 ? ids[pos + 1] : null;
  const jump = (to: string | null, side: "izq" | "der" | null = null) => {
    if (!to) return;
    setSlide(side);
    keepSorting(sorting && editing);
    location.replace(href({ name: "item", id: to }));
  };
  const nextToSort = () => {
    const to = next ?? prev;
    if (to) jump(to, next ? "izq" : "der");
    else go({ name: "home" });
  };

  const flash = (t: string) => {
    setMsg(t);
    setTimeout(() => setMsg(""), 2500);
  };

  const analyzeVideoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setAsking(true);
    flash("Extracting frames locally…");
    try {
      const { frames, cover } = await extractVideoFrames(file);
      if (!it.thumbnail) {
        const compressed = await compressImageDataUrl(cover);
        updateItem(it.id, { thumbnail: compressed });
      }
      const r = await enrichItem(it.id, frames);
      flash(r.ok ? "Card enriched from video frames" : r.message);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not read video file.");
    } finally {
      setAsking(false);
    }
  };

  const actions = {
    share: async () => {
      setMenu(false);
      try {
        flash((await shareFlashcard(it, cat)) === "compartida" ? "Shared" : "Image downloaded");
      } catch {
        // User dismissed share sheet.
      }
    },
    copy: () => {
      setMenu(false);
      navigator.clipboard.writeText(it.url.split("#")[0]).then(
        () => flash("Link copied"),
        () => flash("Could not copy"),
      );
    },
    photos: () => {
      setMenu(false);
      setPicking(true);
    },
    ask: () => {
      setMenu(false);
      setAskOpen("pedir");
    },
    reread: () => {
      setMenu(false);
      setAskOpen("releer");
    },
    edit: () => {
      setMenu(false);
      setEditing(true);
      setTimeout(() => editRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    },
  };

  const words = doneWords(cat);
  const maps = it.place ? mapsLink(it) : null;
  const directions = hasMap ? directionsLink(it) : null;
  const buy = isProduct ? whereToBuy(it) : null;
  const ownLink = buy && !buy.search ? buy.href : !isTikTok(it.url) && !isGoogleMaps(it.url) && /^https?:/.test(it.url) ? it.url : null;
  const facts: { icon: string; label: string; value: string }[] = [
    ...(it.place ? [{ icon: "pin", label: "Area", value: it.place.path.slice(-2).filter((x, i, a) => a.indexOf(x) === i).join(", ") }] : []),
    ...(d.cuisine ? [{ icon: "chef", label: "Cuisine", value: d.cuisine }] : []),
    ...(d.price && !isProduct ? [{ icon: "euro", label: "Price", value: d.price }] : []),
    ...(d.minutes ? [{ icon: "clock", label: "Time", value: `${d.minutes} min` }] : []),
    ...(d.difficulty ? [{ icon: "gauge", label: "Difficulty", value: d.difficulty }] : []),
    ...(d.format ? [{ icon: "tag", label: "Format", value: d.format }] : []),
    ...(d.rating ? [{ icon: "heart", label: "Your rating", value: `${d.rating} / 5` }] : []),
  ];

  return (
    <div className="page itempage">
      {cameFromMap(it.id) ? (
        <a className="back" href={href({ name: "map" })} onClick={(e) => { e.preventDefault(); history.back(); }}><Icon name="back" size={16} /> Map</a>
      ) : (
        <a className="back" href={href({ name: "category", id: backCat.id })}><Icon name="back" size={16} /> {backCat.name}</a>
      )}

      <Swipe onPrev={prev ? () => jump(prev, "der") : undefined} onNext={next ? () => jump(next, "izq") : undefined}>
        <article className={`flash ${slideIn ? `in-${slideIn}` : ""}`} style={{ "--cat": `var(--c-${cat.color}-i)`, "--cat-bg": `var(--c-${cat.color})` } as React.CSSProperties}>
          <div className="flash-hero">
            {picking && it.photos ? (
              <PhotoPicker
                photos={it.photos}
                kind={d.carrusel}
                first={choosing}
                onDone={(kind, photos) => {
                  setPicking(false);
                  const n = finishCarousel(it.id, kind, photos);
                  if (n > 1) flash(`${n} cards created and queued for enrichment`);
                  else flash(choosing ? "Queued for enrichment with these photos" : "Queued for re-analysis with these photos");
                }}
                onWarn={flash}
              />
            ) : it.photos ? (
              <Gallery photos={it.photos.some((p) => p.keep) ? it.photos.filter((p) => p.keep) : it.photos} title={it.title} />
            ) : (
              <Media item={it} cat={cat} />
            )}
            <button className="dots" aria-label="More options" aria-expanded={menu} onClick={() => setMenu(!menu)}>
              <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
                <circle cx="4" cy="10" r="2" /><circle cx="10" cy="10" r="2" /><circle cx="16" cy="10" r="2" />
              </svg>
            </button>
            {menu && (
              <>
                <div className="menu-veil" onClick={() => setMenu(false)} />
                <div className="menu" role="menu">
                  <button role="menuitem" onClick={actions.copy}><Icon name="copy" size={16} /> Copy link</button>
                  <a role="menuitem" href={it.url} target="_blank" rel="noreferrer" onClick={() => setMenu(false)}>
                    <Icon name="link" size={16} /> {isTikTok(it.url) ? "Open in TikTok" : isGoogleMaps(it.url) ? "Open in Google Maps" : "Open original link"}
                  </a>
                  {it.photos && it.photos.filter((p) => !p.intro).length > 1 && (
                    <button role="menuitem" onClick={actions.photos}><Icon name="photos" size={16} /> Choose photos</button>
                  )}
                  {hasAiConfigured() && (
                    <button role="menuitem" onClick={() => { setMenu(false); videoRef.current?.click(); }}>
                      <Icon name="play" size={16} /> Analyze video file
                    </button>
                  )}
                  {(it.status === "listo" || it.status === "revisar") && (
                    <>
                      <button role="menuitem" onClick={actions.reread}><Icon name="spark" size={16} /> Re-analyze with AI</button>
                      <button role="menuitem" onClick={actions.ask}><Icon name="spark" size={16} /> Request AI revision</button>
                    </>
                  )}
                </div>
              </>
            )}
          </div>

          <div className="flash-b">
            <CatIcon id={cat.id} className="big" />
            <CatTag cat={cat} sub={it.subcategory} />
            <h1>{it.title}</h1>
            {isProduct && (d.brand || d.model) && <p className="flash-sub">{productName(d)}</p>}
            {it.status === "procesando" && <span className="pill wait">Analyzing with AI…</span>}
            {it.status === "pendiente" && (
              <span className="pill wait">
                {d.investigar !== undefined ? "Pending deep AI research" : d.indicaciones !== undefined ? "Pending AI revision" : d.releer ? "Pending AI re-analysis" : "Pending"}
              </span>
            )}
            {(it.status === "pendiente" || it.status === "procesando") && (d.indicaciones || d.investigar) && (
              <p className="note">Instructions: {d.indicaciones || d.investigar}</p>
            )}
            {it.status === "revisar" && <span className="pill todo">Needs review: check or edit details</span>}

            <div className="actions" role="toolbar" aria-label="Actions">
              <button onClick={actions.share}><span><Icon name="share" /></span>Share</button>
              {maps && (
                <a href={maps} target="_blank" rel="noreferrer"><span><Icon name="pin" /></span>Google Maps</a>
              )}
              {ownLink && (
                <a href={ownLink} target="_blank" rel="noreferrer"><span><Icon name={isProduct ? "bag" : "link"} /></span>{isProduct ? "Store" : "Open link"}</a>
              )}
              <button className={it.done ? "on" : ""} aria-pressed={it.done} onClick={() => updateItem(it.id, { done: !it.done })}>
                <span><Icon name="check" /></span>{it.done ? words.done : words.todo}
              </button>
              <button className={editing ? "on" : ""} onClick={actions.edit}><span><Icon name="edit" /></span>{sorting ? "Organize" : "Edit"}</button>
            </div>

            {isProduct && <ProductSpec item={it} />}

            {facts.length > 0 && (
              <dl className="factgrid">
                {facts.map((x) => (
                  <div key={x.label}>
                    <dt><Icon name={x.icon} size={14} /> {x.label}</dt>
                    <dd>{x.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {it.categoryId === "wishlist" && cat.subcategories.length > 0 && (
              <div className="sec">
                <h2>Priority</h2>
                <div className="seg wide" role="group" aria-label="Priority">
                  {cat.subcategories.map((sub) => (
                    <button key={sub} className={it.subcategory === sub ? "on" : ""} aria-pressed={it.subcategory === sub} onClick={() => updateItem(it.id, { subcategory: sub })}>
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {it.summary && (
              <div className="sec">
                <h2>Summary</h2>
                <p className="summary">{it.summary}</p>
              </div>
            )}
            {it.note && (
              <blockquote className="note">
                <span>Your note</span>
                {it.note}
              </blockquote>
            )}
            {askOpen ? (
              <AskAI
                item={it}
                reread={askOpen === "releer"}
                onClose={() => setAskOpen(false)}
                onSent={(t) => {
                  setAskOpen(false);
                  flash(t);
                }}
              />
            ) : (
              (it.status === "pendiente" || it.status === "listo" || it.status === "revisar") && (
                <button className="linkbtn ask" onClick={() => setAskOpen("pedir")}>
                  {it.status === "pendiente" ? (it.note ? "Edit note for AI" : "Add note for AI") : "Request AI revision"}
                </button>
              )
            )}
            {d.points && d.points.length > 0 && (
              <div className="sec points">
                <h2>Key takeaways</h2>
                <ol>
                  {d.points.map((x, i) => <li key={i}>{x}</li>)}
                </ol>
              </div>
            )}
            {d.picks && d.picks.length > 0 && (
              <div className="sec picks">
                <h2>Featured picks</h2>
                <ul>
                  {d.picks.map((p, i) => {
                    const w = whereToBuy(p);
                    return (
                      <li key={`${p.name}-${i}`}>
                        <a href={w.href} target="_blank" rel="noreferrer" title={w.search ? "Search" : "Open link"}>
                          <span className="pick-n">{i + 1}</span>
                          <span>
                            <strong>{p.name}</strong>
                            {p.note && <small>{p.note}</small>}
                          </span>
                          {p.price && <em>{p.price}</em>}
                          <i aria-hidden="true"><Icon name={w.search ? "search" : "link"} size={15} /></i>
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
            {d.dishes && d.dishes.length > 0 && (
              <div className="sec">
                <h2>{isFood ? "Popular dishes" : "Highlights"}</h2>
                <div className="dishes">
                  {d.dishes.map((x) => <span key={x}>{x}</span>)}
                </div>
              </div>
            )}
            {d.ingredients && (
              <div className="sec">
                <h2>Ingredients</h2>
                <ul className="ingredients">
                  {d.ingredients.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            )}
            {it.place && (hasMap || maps) && (
              <div className="sec">
                <h2>Location</h2>
                {hasMap && (
                  <div className="mapwrap small">
                    <PinMap items={[it]} className="itemmap" zoom={16} names />
                  </div>
                )}
                {it.place.address && <p className="address">{it.place.address}</p>}
                <div className="btns">
                  {maps && <a className="btn pri" href={maps} target="_blank" rel="noreferrer"><Icon name="pin" size={16} /> Open in Google Maps</a>}
                  {directions && <a className="btn" href={directions} target="_blank" rel="noreferrer"><Icon name="route" size={16} /> Directions</a>}
                  {hasMap && !hasOwnMap(cat.id) && (
                    <button className={`btn ${d.enMapa ? "on" : ""}`} aria-pressed={!!d.enMapa} onClick={() => updateItem(it.id, { details: { ...d, enMapa: d.enMapa ? undefined : true } })}>
                      <Icon name={d.enMapa ? "check" : "map"} size={16} /> {d.enMapa ? "Shown on main map" : "Show on main map"}
                    </button>
                  )}
                </div>
              </div>
            )}
            {it.tags.length > 0 && <div className="hashtags">{it.tags.map((t) => <span key={t}>#{t}</span>)}</div>}
            <input ref={videoRef} type="file" accept="video/*" hidden onChange={(e) => void analyzeVideoFile(e)} />
            {it.status === "pendiente" && (
              hasAiConfigured() ? (
                <div className="btns">
                  <button
                    className="btn"
                    disabled={asking}
                    onClick={async () => {
                      setAsking(true);
                      const r = await enrichItem(it.id);
                      setAsking(false);
                      flash(r.ok ? "Card enriched with AI" : r.message);
                    }}
                  >
                    {asking ? "Enriching…" : "Enrich with AI"}
                  </button>
                  <button className="btn" type="button" disabled={asking} onClick={() => videoRef.current?.click()}>
                    Analyze video file
                  </button>
                </div>
              ) : (
                <a className="btn" href={href({ name: "settings" })}>
                  Set up AI in Settings
                </a>
              )
            )}
            {it.status === "revisar" && (
              <div className="btns">
                <button className="btn" onClick={() => updateItem(it.id, { status: "listo" })}>Looks good</button>
                <button className="btn" onClick={() => setAskOpen("pedir")}>Revise with AI</button>
                {hasAiConfigured() && (
                  <button className="btn" type="button" disabled={asking} onClick={() => videoRef.current?.click()}>
                    Analyze video file
                  </button>
                )}
              </div>
            )}
            <footer>
              <span>
                <Icon name="calendar" size={13} /> Saved {new Date(it.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
              </span>
              {it.author && (
                <a href={isTikTok(it.url) ? `https://www.tiktok.com/@${it.author}` : it.url} target="_blank" rel="noreferrer">
                  <Icon name="user" size={13} /> @{it.author}
                </a>
              )}
            </footer>
          </div>
        </article>
      </Swipe>

      {ids.length > 1 && pos >= 0 && (
        <nav className="pager" aria-label="Other cards">
          <button className="iconbtn" disabled={!prev} onClick={() => jump(prev, "der")} aria-label="Previous"><Icon name="back" size={18} /></button>
          <span>{pos + 1} <i>/</i> {ids.length}</span>
          <button className="iconbtn" disabled={!next} onClick={() => jump(next, "izq")} aria-label="Next"><Icon name="chevron" size={18} /></button>
        </nav>
      )}
      {msg && <p className="toast" role="status" key={msg}>{msg}</p>}

      {editing && (
        <EditPanel
          it={it}
          cat={cat}
          cats={categoriesOf(s)}
          isFood={isFood}
          isProduct={isProduct}
          doneLabel={sorting && !unsorted(it) ? (next ?? prev ? "Save & next" : "Save") : "Done"}
          ref={editRef}
          onClose={() => {
            if (sorting && !unsorted(it)) nextToSort();
            else setEditing(false);
          }}
          onDeleted={() => (sorting ? nextToSort() : go({ name: "category", id: backCat.id }))}
        />
      )}
    </div>
  );
}

function AskAI({ item, reread, onClose, onSent }: { item: Item; reread?: boolean; onClose: () => void; onSent: (msg: string) => void }) {
  if (reread) return <Reread item={item} onClose={onClose} onSent={onSent} />;
  const fresh = item.status === "pendiente" && item.details.indicaciones === undefined && item.details.investigar === undefined;
  const [text, setText] = useState(fresh ? item.note ?? "" : item.details.indicaciones ?? item.details.investigar ?? "");
  const [deep, setDeep] = useState(!fresh && item.details.investigar !== undefined);
  const send = () => {
    const t = text.trim();
    if (fresh) {
      updateItem(item.id, { note: t || undefined });
      onSent(t ? "Note saved for AI" : "Note cleared");
      return;
    }
    const { investigar: _i, indicaciones: _r, ...rest } = item.details;
    updateItem(item.id, { status: "pendiente", details: deep ? { ...rest, investigar: t } : { ...rest, indicaciones: t } });
    onSent(deep ? "Marked for deep research" : "Marked for AI revision");
  };
  return (
    <form
      className="edit ask-box"
      onSubmit={(e) => {
        e.preventDefault();
        send();
      }}
    >
      <label htmlFor={`ask-${item.id}`}>{fresh ? "Your note for AI" : "What should the AI revise?"}</label>
      <textarea
        id={`ask-${item.id}`}
        rows={3}
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        placeholder={
          fresh
            ? "What matters to you: «the lamp in the background», «the second spot», «the recipe, not the bar»…"
            : "«Focus on the bag, not the jacket», «this is in Lisbon», «move to Gifts»… Leave blank to re-check everything."
        }
      />
      {!fresh && (
        <label className="inline">
          <input type="checkbox" checked={deep} onChange={(e) => setDeep(e.target.checked)} />
          Deep research (expand summary with more detail)
        </label>
      )}
      <div className="btns">
        <button className="btn pri" type="submit">{fresh ? "Save note" : "Save revision"}</button>
        <button className="btn" type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

function Reread({ item, onClose, onSent }: { item: Item; onClose: () => void; onSent: (msg: string) => void }) {
  const [text, setText] = useState(item.note ?? "");
  return (
    <form
      className="edit ask-box"
      onSubmit={(e) => {
        e.preventDefault();
        rereadItem(item.id, text);
        onSent("Queued for re-analysis with your note");
      }}
    >
      <label htmlFor={`releer-${item.id}`}>Your note</label>
      <textarea
        id={`releer-${item.id}`}
        rows={3}
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        placeholder="What matters to you: «the lamp in the background», «the second restaurant», «the recipe»…"
      />
      <span className="muted small">
        The AI will re-analyze {item.photos?.length ? "these photos" : "this link"} following your note while keeping your own edits (rating, status, trip group).
      </span>
      <div className="btns">
        <button className="btn pri" type="submit">Re-analyze</button>
        <button className="btn" type="button" onClick={onClose}>Cancel</button>
      </div>
    </form>
  );
}

export function ProductSpec({ item }: { item: Item }) {
  const d = item.details;
  const name = productName(d);
  const w = whereToBuy(item);
  const rows: [string, string | number | undefined][] = [
    ["Brand", d.brand],
    ["Model", d.model],
    ["Year", d.year],
    ["Store", d.store],
  ];
  const shown = rows.filter(([, v]) => v !== undefined && v !== "");
  if (!shown.length && !d.link && !d.price && (item.categoryId !== "wishlist" || d.picks?.length)) return null;
  return (
    <div className="spec">
      {d.price && (
        <div className="spec-price">
          <span>Price</span>
          <strong>{d.price}</strong>
        </div>
      )}
      {shown.length > 0 && (
        <dl>
          {shown.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {(item.categoryId === "wishlist" || shown.length > 0 || d.link) && (
        <a className="btn pri buy" href={w.href} target="_blank" rel="noreferrer">
          <Icon name={w.search ? "search" : "bag"} size={16} />
          {w.search ? `Search ${name ? `«${name}»` : "online"}` : `Buy at ${hostOf(w.href)}`}
        </a>
      )}
    </div>
  );
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "store";
  }
};

export function Media({ item, cat }: { item: Item; cat: Category }) {
  const [state, setState] = useState<"portada" | "cargando" | string>("portada");
  const tiktok = isTikTok(item.url);

  useEffect(() => {
    setState("portada");
  }, [item.id]);

  const verTikTok = async () => {
    setState("cargando");
    const vid = await resolveVideoId(item.url);
    if (vid) setState(vid);
    else {
      setState("portada");
      window.open(item.url, "_blank", "noreferrer");
    }
  };

  if (state !== "portada" && state !== "cargando") {
    return (
      <div className="player">
        <iframe
          src={`https://www.tiktok.com/player/v1/${state}?autoplay=1&description=0&music_info=0&rel=0`}
          title={item.title}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          allowFullScreen
        />
      </div>
    );
  }
  if (!tiktok) return <Thumb item={item} color={cat.color} className="flash-th" />;
  return (
    <button className="flash-media" aria-label="Play video" onClick={verTikTok}>
      <Thumb item={item} color={cat.color} className="flash-th" />
      <span className={`play ${state === "cargando" ? "loading" : ""}`} aria-hidden="true"><Icon name="play" size={22} /></span>
    </button>
  );
}

export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const [n, setN] = useState(0);
  return (
    <div className="gallery">
      <div
        className="gallery-strip"
        onScroll={(e) => {
          const el = e.currentTarget;
          setN(Math.round(el.scrollLeft / el.clientWidth));
        }}
      >
        {photos.map((p, i) => (
          <img key={p.url} src={p.url} alt={photos.length > 1 ? `${title}, photo ${i + 1}` : title} decoding="async" loading={i ? "lazy" : "eager"} />
        ))}
      </div>
      {photos.length > 1 && <span className="gallery-n">{n + 1}/{photos.length}</span>}
    </div>
  );
}

function PhotoPicker({ photos: initial, kind: initialKind, first, onDone, onWarn }: { photos: Photo[]; kind?: CarouselKind; first: boolean; onDone: (kind: CarouselKind, photos: Photo[]) => void; onWarn: (t: string) => void }) {
  const [kind, setKind] = useState<CarouselKind>(initialKind ?? "guia");
  const [photos, setPhotos] = useState(initial);
  const options = kind === "opciones";
  const hasIntro = photos[0]?.intro === true;
  const kept = photos.filter((p) => p.keep && !p.intro).length;
  const pickable = photos.length - (hasIntro ? 1 : 0);

  const choose = (k: CarouselKind) => {
    if (k === kind) return;
    setKind(k);
    setPhotos(
      k === "opciones"
        ? photos.map((p, i) => ({ url: p.url, keep: false, ...(i === 0 && photos.length > 2 ? { intro: true } : {}) }))
        : photos.map((p) => ({ url: p.url, keep: true })),
    );
  };
  const toggle = (i: number) => {
    if (photos[i].intro) return onWarn("This slide explains the list. Uncheck the option below to pick it.");
    if (!options && photos[i].keep && kept === 1) return onWarn("Keep at least one photo");
    setPhotos(photos.map((p, j) => (j === i ? { ...p, keep: !p.keep } : p)));
  };
  const toggleIntro = () =>
    setPhotos(photos.map((p, i) => (i === 0 ? (p.intro ? { url: p.url, keep: false } : { url: p.url, keep: false, intro: true }) : p)));
  const done = () => {
    if (kept === 0) return onWarn(options ? "Pick at least one option" : "Keep at least one photo");
    onDone(kind, photos);
  };

  return (
    <div className="picker">
      <div className="picker-head">
        <b>{first ? "What kind of carousel is this?" : "Carousel photos"}</b>
      </div>
      <div className="ckind" role="radiogroup" aria-label="Carousel type">
        <button role="radio" aria-checked={!options} className={!options ? "on" : ""} onClick={() => choose("guia")}>
          <b>Single guide</b>
          <small>Sequential slides · one card</small>
        </button>
        <button role="radio" aria-checked={options} className={options ? "on" : ""} onClick={() => choose("opciones")}>
          <b>Multiple picks</b>
          <small>Pick favorites · one card each</small>
        </button>
      </div>
      <span className="muted small">
        {options
          ? `${kept} of ${pickable} selected${kept > 1 ? ` · creates ${kept} cards` : ""}`
          : `${kept} of ${photos.length} · all kept slides analyzed in order`}
      </span>
      <div className="picker-grid">
        {photos.map((p, i) => (
          <button key={p.url} className={`${p.keep ? "on" : ""} ${p.intro ? "intro" : ""}`} aria-pressed={p.keep} aria-label={p.intro ? "Slide 1, list intro" : `Photo ${i + 1}`} onClick={() => toggle(i)}>
            <img src={p.url} alt="" decoding="async" loading="lazy" />
            {p.intro ? (
              <span className="tag-intro">Intro</span>
            ) : (
              <span className="check" aria-hidden="true">
                {p.keep && (
                  <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.5l2.5 2.5L11 4.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                )}
              </span>
            )}
            {!options && <span className="num" aria-hidden="true">{i + 1}</span>}
          </button>
        ))}
      </div>
      {options && photos.length > 1 && (
        <label className="intro-opt">
          <input type="checkbox" checked={hasIntro} onChange={toggleIntro} />
          <span>First photo explains what the list is about (used as context for each card).</span>
        </label>
      )}
      <div className="btns">
        {!options && kept < photos.length && <button className="btn" onClick={() => setPhotos(photos.map((p) => ({ ...p, keep: true })))}>Select all</button>}
        <button className="btn pri" onClick={done}>{options && kept > 1 ? `Create ${kept} cards` : first ? "Done" : "Save"}</button>
      </div>
    </div>
  );
}

function Swipe({ onPrev, onNext, children }: { onPrev?: () => void; onNext?: () => void; children: React.ReactNode }) {
  const [dx, setDx] = useState(0);
  const [fly, setFly] = useState(false);
  const start = useRef<{ x: number; y: number; horizontal: boolean | null } | null>(null);
  const setX = (x: number, animate = false) => {
    setFly(animate);
    setDx(x);
  };
  return (
    <div
      className="swipe"
      style={{
        transform: dx ? `translate3d(${dx}px, 0, 0) rotate(${dx / 45}deg)` : undefined,
        opacity: dx ? Math.max(0.4, 1 - Math.abs(dx) / 500) : undefined,
        transition: fly ? "transform 0.22s var(--ease), opacity 0.22s" : "none",
      }}
      onTouchStart={(e) => {
        if ((e.target as HTMLElement).closest(".map, .gallery-strip")) return;
        const t = e.touches[0];
        start.current = { x: t.clientX, y: t.clientY, horizontal: null };
      }}
      onTouchMove={(e) => {
        const s = start.current;
        if (!s) return;
        const t = e.touches[0];
        const dx = t.clientX - s.x;
        const dy = t.clientY - s.y;
        if (s.horizontal === null && Math.abs(dx) + Math.abs(dy) > 10) s.horizontal = Math.abs(dx) > Math.abs(dy);
        if (!s.horizontal) return;
        const blocked = (dx > 0 && !onPrev) || (dx < 0 && !onNext);
        setX(blocked ? dx / 4 : dx);
      }}
      onTouchEnd={(e) => {
        const s = start.current;
        start.current = null;
        if (!s?.horizontal) return;
        const dx = e.changedTouches[0].clientX - s.x;
        if (dx > 70 && onPrev) {
          setX(window.innerWidth, true);
          setTimeout(onPrev, 150);
        } else if (dx < -70 && onNext) {
          setX(-window.innerWidth, true);
          setTimeout(onNext, 150);
        } else setX(0, true);
      }}
    >
      {children}
    </div>
  );
}

const EditPanel = forwardRef<HTMLElement, { it: Item; cat: Category; cats: Category[]; isFood: boolean; isProduct: boolean; doneLabel: string; onClose: () => void; onDeleted: () => void }>(
  function EditPanel({ it, cat, cats, isFood, isProduct, doneLabel, onClose, onDeleted }, ref) {
    const [confirmDelete, setConfirmDelete] = useState(false);
    const allItems = useStore().items;
    const setCategory = (categoryId: string) =>
      updateItem(it.id, { categoryId, subcategory: undefined, status: it.status === "revisar" ? "listo" : it.status });
    const setDetail = (k: "brand" | "model" | "link", v: string) => {
      const value = k === "link" ? safeLink(v) : v.trim() || undefined;
      if (value !== it.details[k]) updateItem(it.id, { details: { ...it.details, [k]: value } });
    };
    return (
      <section className="edit" ref={ref}>
        <div className="subedit-head">
          <h2 className="section-t">Organize &amp; edit</h2>
          <button className="linkbtn" onClick={onClose}>{doneLabel}</button>
        </div>
        <label htmlFor="f-cat">Category</label>
        <SelectWithNew
          id="f-cat"
          value={it.categoryId}
          options={[
            ...(it.categoryId === INBOX_ID ? [{ value: INBOX_ID, label: "Inbox" }] : []),
            ...cats.map((c) => ({ value: c.id, label: c.name })),
          ]}
          newLabel="+ New category…"
          placeholder="Category name"
          onPick={setCategory}
          onCreate={(name) => {
            const id = addCategory(name);
            if (id) setCategory(id);
          }}
        />
        {it.categoryId !== INBOX_ID && (
          <>
            <label htmlFor="f-sub">Subcategory</label>
            <SelectWithNew
              id="f-sub"
              value={it.subcategory ?? ""}
              options={[{ value: "", label: "No subcategory" }, ...cat.subcategories.map((x) => ({ value: x, label: x }))]}
              newLabel="+ New subcategory…"
              placeholder={`New subcategory in ${cat.name}`}
              onPick={(v) => updateItem(it.id, { subcategory: v || undefined })}
              onCreate={(name) => {
                const sub = addSubcategory(cat.id, name);
                if (sub) updateItem(it.id, { subcategory: sub });
              }}
            />
          </>
        )}
        {cat.view === "destinos" && (
          <>
            <label htmlFor="f-grupo">Trip group</label>
            <SelectWithNew
              id="f-grupo"
              value={groupOf(it)}
              options={[...groupNames(allItems.filter((i) => i.categoryId === cat.id)).map((g) => ({ value: g, label: g })), { value: NO_GROUP, label: NO_GROUP }]}
              newLabel="+ New group…"
              placeholder="Group name"
              onPick={(v) => moveToGroup(it, v)}
              onCreate={(v) => moveToGroup(it, v)}
            />
          </>
        )}
        <label htmlFor="f-title">Title</label>
        <input id="f-title" key={`t-${it.id}`} defaultValue={it.title} onBlur={(e) => e.target.value.trim() && updateItem(it.id, { title: e.target.value.trim() })} />
        {isProduct && (
          <>
            <label htmlFor="f-brand">Brand</label>
            <input id="f-brand" key={`b-${it.id}`} defaultValue={it.details.brand ?? ""} placeholder="Mercedes-Benz, Casio…" onBlur={(e) => setDetail("brand", e.target.value)} />
            <label htmlFor="f-model">Exact model</label>
            <input id="f-model" key={`m-${it.id}`} defaultValue={it.details.model ?? ""} placeholder="380 SL, MDV-106…" onBlur={(e) => setDetail("model", e.target.value)} />
            <label htmlFor="f-link">Store link</label>
            <input id="f-link" key={`l-${it.id}`} type="url" inputMode="url" defaultValue={it.details.link ?? ""} placeholder="https://…" onBlur={(e) => setDetail("link", e.target.value)} />
          </>
        )}
        <label htmlFor="f-note">Your note</label>
        <textarea id="f-note" key={`n-${it.id}`} rows={2} defaultValue={it.note ?? ""} placeholder="Who to go with, what to order, what to check…" onBlur={(e) => updateItem(it.id, { note: e.target.value || undefined })} />
        <label className="inline" htmlFor="f-done">
          <input id="f-done" type="checkbox" checked={it.done} onChange={(e) => updateItem(it.id, { done: e.target.checked })} />
          {isFood ? "Visited" : cat.view === "escaparate" ? "Bought" : cat.view === "carteles" ? "Watched" : "Done"}
        </label>
        {!hasOwnMap(cat.id) && (
          <label className="inline" htmlFor="f-enmapa">
            <input id="f-enmapa" type="checkbox" checked={!!it.details.enMapa} onChange={(e) => updateItem(it.id, { details: { ...it.details, enMapa: e.target.checked || undefined } })} />
            Show on main map{it.place?.lat == null ? " (once coordinates are added)" : ""}
          </label>
        )}
        {confirmDelete ? (
          <div className="btns">
            <button className="btn danger" onClick={() => { removeItem(it.id); onDeleted(); }}>Yes, delete</button>
            <button className="btn" onClick={() => setConfirmDelete(false)}>Cancel</button>
          </div>
        ) : (
          <button className="linkbtn danger" onClick={() => setConfirmDelete(true)}>Delete card</button>
        )}
      </section>
    );
  },
);
