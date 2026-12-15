import { useState } from "react";
import { stagger } from "../components";
import { isPending } from "../data/types";
import { CatIcon, Icon } from "../icons";
import { hasAiConfigured } from "../lib/ai";
import { href } from "../lib/router";
import { categoriesOf, enrichPending, INBOX_ID, removeSamples, useStore } from "../lib/store";

export function Home() {
  const s = useStore();
  const cats = categoriesOf(s);
  const inbox = s.items.filter((i) => i.categoryId === INBOX_ID || i.status === "revisar");
  const pending = s.items.filter((i) => isPending(i.status)).length;
  const hasSamples = s.items.some((i) => i.sample);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="page home">
      <header className="hello">
        <span className="eyebrow">Guardados</span>
        <h1>Everything you want to try</h1>
      </header>

      <a className="search-link" href={href({ name: "search" })}>
        <Icon name="search" size={18} />
        <span>Search {s.items.length} saved items</span>
      </a>

      {(inbox.length > 0 || pending > 0) && (
        <div className="status-row">
          {inbox.length > 0 && (
            <a className="inbox" href={href({ name: "category", id: INBOX_ID })}>
              <span className="inbox-n">{inbox.length}</span>
              <span>
                <b>Inbox</b>
                <small>Review and move to a category</small>
              </span>
              <Icon name="chevron" size={18} />
            </a>
          )}
          {pending > 0 && (
            <p className="pending-note">
              <Icon name="spark" size={16} />
              <span>
                {pending} pending {pending === 1 ? "item" : "items"}
              </span>
              {hasAiConfigured() ? (
                <button
                  className="linkbtn"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    setNotice("Enriching…");
                    const r = await enrichPending(10);
                    setBusy(false);
                    if (r.done > 0 && r.failed === 0) setNotice(`${r.done} enriched`);
                    else if (r.done > 0) setNotice(`${r.done} enriched, ${r.failed} failed`);
                    else setNotice(r.message ?? "Could not enrich");
                  }}
                >
                  {notice || "Enrich with AI"}
                </button>
              ) : (
                <a className="linkbtn" href={href({ name: "settings" })}>
                  Set up AI
                </a>
              )}
            </p>
          )}
        </div>
      )}

      <section className="stack">
        <div className="tgroup-head">
          <h2 className="section-t">Categories</h2>
          <a className="linkbtn" href={href({ name: "categories" })}>
            <Icon name="edit" size={14} /> Edit
          </a>
        </div>
        <div className="tiles">
          {cats.map((c, i) => {
            const mine = s.items.filter((x) => x.categoryId === c.id);
            const covers = mine.filter((x) => x.thumbnail).slice(0, 3);
            return (
              <a
                key={c.id}
                className="tile"
                href={href({ name: "category", id: c.id })}
                style={{ "--cat": `var(--c-${c.color}-i)`, "--cat-bg": `var(--c-${c.color})`, ...stagger(i) } as React.CSSProperties}
              >
                <CatIcon id={c.id} className="big" />
                <span className="tile-ico"><CatIcon id={c.id} /></span>
                <span className="tile-txt">
                  <b>{c.name}</b>
                  <span>{mine.length === 1 ? "1 saved" : `${mine.length} saved`}</span>
                </span>
                {covers.length > 0 && (
                  <span className="tile-covers" aria-hidden="true">
                    {covers.map((x) => <img key={x.id} src={x.thumbnail} alt="" loading="lazy" referrerPolicy="no-referrer" />)}
                  </span>
                )}
              </a>
            );
          })}
        </div>
      </section>

      {hasSamples && (
        <div className="notice">
          <p>These sample cards show how each category looks.</p>
          <button className="btn" onClick={removeSamples}>
            Clear samples
          </button>
        </div>
      )}
    </div>
  );
}
