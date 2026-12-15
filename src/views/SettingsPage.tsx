import { useEffect, useRef, useState } from "react";
import { AI_PROVIDERS, DEFAULT_AI_MODEL, loadAiConfig, saveAiConfig, type AiProvider } from "../lib/ai";
import { downloadBackup, parseBackup } from "../lib/backup";
import { estimateItemsStorage, formatBytes } from "../lib/mediaLocal";
import { compactThumbnails, importBackup, useStore } from "../lib/store";
import { href } from "../lib/router";
import { FONDOS, setFondo, useFondo } from "../lib/theme";

function Fondo() {
  const fondo = useFondo();
  const custom = !FONDOS.some((f) => f.color === fondo);
  return (
    <section className="edit">
      <h2 className="section-t">App background</h2>
      <div className="fondos" role="radiogroup" aria-label="App background">
        {FONDOS.map((f) => (
          <button key={f.color} role="radio" aria-checked={fondo === f.color} className={`fondo${fondo === f.color ? " on" : ""}`} onClick={() => setFondo(f.color)}>
            <i style={{ background: f.color }} />
            {f.name}
          </button>
        ))}
        <label className={`fondo${custom ? " on" : ""}`}>
          <input type="color" value={fondo} onChange={(e) => setFondo(e.target.value)} aria-label="Custom color" />
          Custom
        </label>
      </div>
    </section>
  );
}

/** Mobile & desktop quick-save guides (100% local, zero server or account required). */
function QuickSaveSection() {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [copied, setCopied] = useState(false);
  const [copiedShortcut, setCopiedShortcut] = useState(false);
  const origin = typeof location !== "undefined" ? location.origin : "";

  const code = `javascript:(function(){var m=function(n){var e=document.querySelector('meta[property="'+n+'"],meta[name="'+n+'"]');return e?e.content:''};var d=String(window.getSelection()||'').trim()||m('og:description')||m('description');var i=m('og:image:secure_url')||m('og:image');var u='${origin}/?url='+encodeURIComponent(location.href)+'&text='+encodeURIComponent(document.title)+(d?'&desc='+encodeURIComponent(d.slice(0,500)):'')+(i?'&img='+encodeURIComponent(i):'');window.open(u,'guardados','width=460,height=680');})()`;
  const shortcutBase = `${origin}/?url=`;

  useEffect(() => {
    linkRef.current?.setAttribute("href", code);
  }, [code]);

  return (
    <section className="edit">
      <h2 className="section-t">Quick save on mobile &amp; desktop</h2>
      <div className="sec">
        <p className="small"><strong>iPhone / iPad — pick ONE of these and stick with it:</strong></p>
        <p className="small muted">
          iOS keeps Safari and Home Screen apps in separate storage, so cards saved in one will not show up in the other.
        </p>
        <p className="small muted">
          <strong>A) Home Screen app (recommended):</strong> in Safari tap <em>Share → Add to Home Screen</em>. Then in TikTok tap <em>Share → Copy link</em>, open Guardados, tap <strong>+</strong> and press <em>Paste link from clipboard</em>.
        </p>
        <p className="small muted">
          <strong>B) Safari + Apple Shortcut (one tap from TikTok, but do not install the app):</strong><br />
          1. In Apple <strong>Shortcuts</strong>, tap <strong>+</strong> and enable <em>Show in Share Sheet</em>.<br />
          2. Optional note: add <em>Ask for Input</em> («What matters in this video?») → <em>URL Encode</em>.<br />
          3. Add <em>Open URLs</em> starting with the prefix below + <code>[Shortcut Input]</code> (and <code>&amp;c=[Encoded Note]</code> if you added a note).
        </p>
        <div className="copy">
          <div>
            <input id="local-shortcut-url" readOnly value={shortcutBase} onFocus={(e) => e.target.select()} aria-label="Local iPhone shortcut URL prefix" />
            <button
              className="btn small"
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(shortcutBase).then(
                  () => {
                    setCopiedShortcut(true);
                    setTimeout(() => setCopiedShortcut(false), 1500);
                  },
                  () => {},
                );
              }}
            >
              {copiedShortcut ? "Copied" : "Copy"}
            </button>
          </div>
        </div>
      </div>

      <div className="sec">
        <p className="small"><strong>Android phone:</strong></p>
        <p className="small muted">
          Install this app from your browser menu (<strong>Add to Home screen / Install app</strong>), then in TikTok tap <strong>Share → Guardados</strong>.
        </p>
      </div>

      <div className="sec">
        <p className="small"><strong>Desktop browser bookmarklet:</strong></p>
        <p className="small muted">
          Drag this button to your bookmarks bar to save any TikTok, restaurant, product, or article in one click.
        </p>
        <div className="btns">
          <a
            ref={linkRef}
            className="btn pri"
            onClick={(e) => {
              e.preventDefault();
            }}
          >
            + Save to Guardados
          </a>
          <button
            className="btn"
            type="button"
            onClick={() => {
              navigator.clipboard.writeText(code).then(
                () => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1800);
                },
                () => {},
              );
            }}
          >
            {copied ? "Code copied" : "Copy bookmarklet"}
          </button>
        </div>
      </div>
    </section>
  );
}

/** Local BYOK AI configuration for OpenAI, Gemini, or Anthropic. */
function AiSettings() {
  const initial = loadAiConfig();
  const [provider, setProvider] = useState<AiProvider>(initial.provider);
  const [apiKey, setApiKey] = useState(initial.apiKey);
  const [model, setModel] = useState(initial.model ?? "");
  const [autoEnrich, setAutoEnrich] = useState(!!initial.autoEnrich);
  const [msg, setMsg] = useState("");

  const active = AI_PROVIDERS.find((p) => p.id === provider) ?? AI_PROVIDERS[0];

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    saveAiConfig({ provider, apiKey, model, autoEnrich });
    setMsg(apiKey.trim() ? "API key saved locally on this device." : "API key removed.");
    setTimeout(() => setMsg(""), 2500);
  };

  const clear = () => {
    setApiKey("");
    setModel("");
    setAutoEnrich(false);
    saveAiConfig({ provider, apiKey: "", model: "", autoEnrich: false });
    setMsg("API key cleared from this device.");
    setTimeout(() => setMsg(""), 2500);
  };

  return (
    <section className="edit">
      <h2 className="section-t">AI enrichment (Bring Your Own Key)</h2>
      <p className="small muted">
        Plug in your own OpenAI, Gemini, or Anthropic key to categorize links, inspect cover/carousel photos and subtitles, summarize them, and pin places on the map. Your key stays strictly on this device.
      </p>
      <form className="edit" style={{ padding: 0, background: "transparent", boxShadow: "none" }} onSubmit={save}>
        <label htmlFor="ai-provider">Provider</label>
        <select id="ai-provider" value={provider} onChange={(e) => setProvider(e.target.value as AiProvider)}>
          {AI_PROVIDERS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <label htmlFor="ai-key">{active.label} API Key</label>
        <input
          id="ai-key"
          type="password"
          autoComplete="off"
          placeholder={active.placeholder}
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
        />
        <label htmlFor="ai-model">Model (optional)</label>
        <input
          id="ai-model"
          placeholder={DEFAULT_AI_MODEL[provider]}
          value={model}
          onChange={(e) => setModel(e.target.value)}
        />
        <label className="inline" htmlFor="ai-auto">
          <input id="ai-auto" type="checkbox" checked={autoEnrich} onChange={(e) => setAutoEnrich(e.target.checked)} />
          Automatically enrich links right after saving
        </label>
        <div className="btns">
          <button className="btn pri" type="submit">
            Save key
          </button>
          {apiKey && (
            <button className="btn" type="button" onClick={clear}>
              Clear key
            </button>
          )}
        </div>
        {msg && <p className="small muted" role="status">{msg}</p>}
      </form>
    </section>
  );
}

/** Export & import cards and subcategories as JSON. */
function BackupSection() {
  const s = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<{ items: ReturnType<typeof parseBackup>["items"]; subs: Record<string, string[]> } | null>(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [compacting, setCompacting] = useState(false);
  const storage = estimateItemsStorage(s.items);

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setMsg("");
    setErr("");
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackup(text);
      setPending(parsed);
    } catch (error) {
      setPending(null);
      setErr(error instanceof Error ? error.message : "Could not read that file.");
    }
  };

  const applyImport = (mode: "merge" | "replace") => {
    if (!pending) return;
    const res = importBackup(pending, mode);
    setPending(null);
    setMsg(
      mode === "replace"
        ? `Backup restored with ${res.added} ${res.added === 1 ? "card" : "cards"}.`
        : `Imported ${res.added} new ${res.added === 1 ? "card" : "cards"}${res.skipped ? ` (${res.skipped} already saved)` : ""}.`,
    );
  };

  return (
    <section className="edit">
      <h2 className="section-t">Backup &amp; restore (JSON)</h2>
      <p className="small muted">
        {s.items.length} saved {s.items.length === 1 ? "card" : "cards"} on this device (~{formatBytes(storage.totalBytes)}
        {storage.imageBytes > 0 ? `, including ${formatBytes(storage.imageBytes)} in cached covers` : ""}). Export a JSON backup anytime or move it to another phone or browser.
      </p>
      <div className="btns">
        <button className="btn" type="button" onClick={() => downloadBackup(s.items, s.subs)}>
          Export JSON
        </button>
        <button className="btn" type="button" onClick={() => fileRef.current?.click()}>
          Import JSON
        </button>
        {storage.imageBytes > 0 && (
          <button
            className="btn"
            type="button"
            disabled={compacting}
            onClick={async () => {
              setCompacting(true);
              const r = await compactThumbnails();
              setCompacting(false);
              setMsg(
                r.updated > 0
                  ? `Optimized ${r.updated} ${r.updated === 1 ? "cover" : "covers"} (saved ${formatBytes(r.savedBytes)}).`
                  : "All cached covers are already optimized.",
              );
            }}
          >
            {compacting ? "Optimizing…" : "Optimize images"}
          </button>
        )}
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => void onFile(e)} />
      </div>
      {pending && (
        <div className="notice">
          <p className="small">
            Ready to import {pending.items.length} {pending.items.length === 1 ? "card" : "cards"}. How would you like to import?
          </p>
          <div className="btns">
            <button className="btn pri small" type="button" onClick={() => applyImport("merge")}>
              Merge (skip duplicates)
            </button>
            <button className="btn danger small" type="button" onClick={() => applyImport("replace")}>
              Replace all
            </button>
            <button className="linkbtn" type="button" onClick={() => setPending(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
      {err && <p className="error" role="alert">{err}</p>}
      {msg && <p className="small muted" role="status">{msg}</p>}
    </section>
  );
}

export function SettingsPage() {
  return (
    <div className="page">
      <header className="hello">
        <span className="eyebrow">Settings</span>
        <h1>Local &amp; private</h1>
      </header>
      <p className="muted">
        Everything lives locally on your device (IndexedDB)—zero accounts, zero passwords, and zero external database.
      </p>
      <section className="edit">
        <h2 className="section-t">Your categories</h2>
        <p className="small muted">Rename, reorder, recolor, or create your own lists.</p>
        <a className="btn" href={href({ name: "categories" })}>
          Manage categories
        </a>
      </section>
      <QuickSaveSection />
      <AiSettings />
      <BackupSection />
      <Fondo />
    </div>
  );
}
