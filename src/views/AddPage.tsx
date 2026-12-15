import { Icon } from "../icons";
import { useEffect, useRef, useState } from "react";
import { SelectWithNew } from "../components";
import { INBOX_ID } from "../data/taxonomy";
import type { Item } from "../data/types";
import { hasAiConfigured, loadAiConfig } from "../lib/ai";
import { compressImageDataUrl, extractVideoFrames } from "../lib/mediaLocal";
import { fetchLinkPreview } from "../lib/preview";
import { safeLink } from "../lib/product";
import { href } from "../lib/router";
import { addCategory, addItem, categoriesOf, enrichItem, findByUrl, newId, updateItem, useStore } from "../lib/store";
import { extractUrl, isTikTok } from "../lib/tiktok";

function fallbackTitle(url: string, text?: string): string {
  const cleaned = text?.replace(url, "").trim();
  if (cleaned) return cleaned.slice(0, 80);
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Saved link";
  }
}

export function AddPage({
  url,
  text,
  note: incomingNote,
  desc,
  img,
}: {
  url?: string;
  text?: string;
  note?: string;
  desc?: string;
  img?: string;
}) {
  const s = useStore();
  const incoming = extractUrl(url, text);
  const [manual, setManual] = useState("");
  const [manualNote, setManualNote] = useState("");
  const [saved, setSaved] = useState<Item | null>(null);
  const [already, setAlready] = useState(false);
  const [error, setError] = useState("");
  const [aiStatus, setAiStatus] = useState("");
  const [enriching, setEnriching] = useState(false);
  const videoRef = useRef<HTMLInputElement>(null);
  const started = useRef(false);
  const aiReady = hasAiConfigured();
  const isPopup = typeof window !== "undefined" && !!window.opener;

  async function runAi(id: string, frames?: string[]) {
    setEnriching(true);
    setAiStatus(frames ? "Analyzing video frames with AI…" : "Enriching with AI…");
    const r = await enrichItem(id, frames);
    setEnriching(false);
    setAiStatus(r.ok ? "Card enriched." : r.message);
  }

  async function onVideoPick(e: React.ChangeEvent<HTMLInputElement>, id: string, currentThumb?: string) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setEnriching(true);
    setAiStatus("Extracting frames locally…");
    try {
      const { frames, cover } = await extractVideoFrames(file);
      if (!currentThumb) {
        const compressed = await compressImageDataUrl(cover);
        updateItem(id, { thumbnail: compressed });
      }
      await runAi(id, frames);
    } catch (err) {
      setEnriching(false);
      setAiStatus(err instanceof Error ? err.message : "Could not read video file.");
    }
  }

  async function save(link: string, extraText?: string, extraNote?: string, extraDesc?: string, extraImg?: string) {
    setError("");
    setAiStatus("");
    const clean = extractUrl(link);
    if (!clean) {
      setError("That does not look like a valid URL. Paste a link starting with https://.");
      return;
    }

    const noteClean = (extraNote ?? "").trim().slice(0, 1000) || undefined;
    const existing = findByUrl(clean);
    if (existing) {
      if (noteClean) {
        const nextNote = existing.note ? `${existing.note}\n${noteClean}` : noteClean;
        updateItem(existing.id, {
          note: nextNote,
          ...(existing.status === "listo" || existing.status === "revisar"
            ? { status: "pendiente", details: { ...existing.details, indicaciones: noteClean } }
            : {}),
        });
      }
      setAlready(true);
      setSaved(existing);
      return;
    }

    const tiktok = isTikTok(clean);
    const preview = await fetchLinkPreview(clean);
    const rawTitle = preview.title ?? (extraText ?? text)?.replace(clean, "").trim();
    const title = tiktok
      ? rawTitle?.slice(0, 80) || "Untitled TikTok"
      : fallbackTitle(clean, rawTitle);

    const captionParts = [
      extraDesc?.trim() || preview.description || (rawTitle && rawTitle !== title ? rawTitle : undefined),
      preview.subtitles ? `Subtitles: ${preview.subtitles}` : undefined,
      preview.stickers ? `On-screen text: ${preview.stickers}` : undefined,
    ].filter(Boolean);
    const caption = captionParts.join("\n").slice(0, 3200) || undefined;

    const rawThumbnail = (img && /^data:image\//i.test(img) ? img : safeLink(extraImg)) ?? preview.thumbnail;
    const thumbnail = rawThumbnail ? await compressImageDataUrl(rawThumbnail) : undefined;
    const photos = preview.photos?.length ? preview.photos.map((u) => ({ url: u, keep: true })) : undefined;

    const details: Item["details"] = {};
    if (preview.hints?.brand) details.brand = preview.hints.brand;
    if (preview.hints?.price) details.price = preview.hints.price;
    if (preview.hints?.cuisine) details.cuisine = preview.hints.cuisine;

    const place = preview.hints?.address
      ? {
          path: [],
          address: preview.hints.address,
          ...(preview.hints.lat != null && preview.hints.lng != null ? { lat: preview.hints.lat, lng: preview.hints.lng } : {}),
        }
      : undefined;

    const isCarousel = (photos?.length ?? 0) > 1;
    const item: Item = {
      id: newId(),
      url: clean,
      source: tiktok ? "tiktok" : "otro",
      createdAt: new Date().toISOString(),
      author: preview.author,
      thumbnail,
      caption,
      photos,
      title,
      categoryId: INBOX_ID,
      place,
      tags: [],
      note: noteClean,
      done: false,
      status: isCarousel ? "elegir" : "pendiente",
      details,
    };
    addItem(item);
    setSaved(item);

    const cfg = loadAiConfig();
    if (!isCarousel && cfg.apiKey.trim() && cfg.autoEnrich) {
      void runAi(item.id);
    }
  }

  useEffect(() => {
    if (incoming && !started.current) {
      started.current = true;
      void save(incoming, text, incomingNote, desc, img);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [incoming]);

  if (saved) {
    const current = s.items.find((i) => i.id === saved.id) ?? saved;
    const isCarousel = current.status === "elegir";
    return (
      <div className="page">
        <div className="saved">
          {current.thumbnail && <img src={current.thumbnail} alt="" />}
          <h1>{already ? "Already saved" : "Saved"}</h1>
          <p>{current.title}</p>
          {!already && !aiStatus && (
            <p className="muted small">
              {isCarousel
                ? "Photo carousel detected! Open the card to choose which photos to keep."
                : aiReady
                  ? "Added to Inbox. Enrich it with AI now or organize it manually."
                  : "Added to Inbox. Edit it below or add your own AI key in Settings."}
            </p>
          )}
          {aiStatus && <p className="small muted">{aiStatus}</p>}
        </div>
        <div className="btns">
          <a className="btn pri" href={href({ name: "item", id: saved.id })}>{isCarousel ? "Choose photos" : "Open card"}</a>
          {aiReady && current.status === "pendiente" && (
            <>
              <button className="btn" type="button" disabled={enriching} onClick={() => void runAi(saved.id)}>
                {enriching ? "Enriching…" : "Enrich with AI"}
              </button>
              <button className="btn" type="button" disabled={enriching} onClick={() => videoRef.current?.click()}>
                Analyze video file
              </button>
              <input ref={videoRef} type="file" accept="video/*" hidden onChange={(e) => void onVideoPick(e, saved.id, current.thumbnail)} />
            </>
          )}
          {isPopup ? (
            <button className="btn" type="button" onClick={() => window.close()}>Close window</button>
          ) : (
            <a className="btn" href={href({ name: "home" })}>Go to Home</a>
          )}
        </div>
        {!already && (
          <div className="edit">
            <label htmlFor="quick-note">Note or what matters to you (optional)</label>
            <textarea
              id="quick-note"
              rows={2}
              maxLength={1000}
              defaultValue={current.note ?? ""}
              placeholder="e.g. «the lamp in the background», «the second restaurant», «try on Friday»…"
              onBlur={(e) => updateItem(saved.id, { note: e.target.value.trim() || undefined })}
            />
            <label htmlFor="quick-cat">Already know where it belongs?</label>
            <SelectWithNew
              id="quick-cat"
              value={current.categoryId === INBOX_ID ? "" : current.categoryId}
              options={[{ value: "", label: "Keep in Inbox for now" }, ...categoriesOf(s).map((c) => ({ value: c.id, label: c.name }))]}
              newLabel="+ New category…"
              placeholder="Category name"
              onPick={(v) => updateItem(saved.id, { categoryId: v || INBOX_ID })}
              onCreate={(name) => {
                const id = addCategory(name);
                if (id) updateItem(saved.id, { categoryId: id });
              }}
            />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="page">
      <a className="back" href={href({ name: "home" })}><Icon name="back" size={16} /> Home</a>
      <header className="hello">
        <span className="eyebrow">Save</span>
        <h1>Paste a link</h1>
      </header>
      {incoming ? (
        <p className="muted">Saving…</p>
      ) : (
        <form
          className="edit"
          onSubmit={(e) => {
            e.preventDefault();
            void save(manual, undefined, manualNote);
          }}
        >
          <button
            className="btn pri"
            type="button"
            onClick={async () => {
              setError("");
              try {
                const clip = await navigator.clipboard.readText();
                const found = extractUrl(clip);
                if (!found) return setError("No link found on your clipboard. In TikTok tap Share → Copy link first.");
                setManual(found);
                void save(found, undefined, manualNote);
              } catch {
                setError("Could not read the clipboard. Paste the link in the box below instead.");
              }
            }}
          >
            Paste link from clipboard
          </button>
          <label htmlFor="f-url">Or paste it here (TikTok, restaurant, product, article…)</label>
          <input id="f-url" inputMode="url" placeholder="https://…" value={manual} onChange={(e) => setManual(e.target.value)} />
          <label htmlFor="f-note-add">What matters in this link? (optional)</label>
          <input id="f-note-add" placeholder="e.g. «the ramen spot in Chamberí»" value={manualNote} onChange={(e) => setManualNote(e.target.value)} />
          <button className="btn" type="submit">Save</button>
          {error && <p className="error">{error}</p>}
          <p className="muted small">
            On mobile? Check <a href={href({ name: "settings" })}>Settings</a> for the 2-step iPhone Shortcut and Android Share guide so you can save straight from TikTok without copying links.
          </p>
        </form>
      )}
    </div>
  );
}
