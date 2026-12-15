// Stateless metadata extractor for saved links (/api/preview?url=https://...).
// Zero database, zero secrets, zero user storage.
// Extracts TikTok public metadata (caption, author, POI, subtitles, carousel photos, cover)
// and OpenGraph / JSON-LD hints for general webpages.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_BYTES = 750_000;
const MAX_IMAGE_BYTES = 220_000;
const BROWSER_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

export function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === "::1" || ip === "::") return true;
  const lower = ip.toLowerCase();
  if (lower.startsWith("fe80:") || lower.startsWith("fc") || lower.startsWith("fd")) return true;
  const v4 = lower.startsWith("::ffff:") ? lower.slice(7) : lower;
  const parts = v4.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

export async function assertSafePublicUrl(rawUrl) {
  let u;
  try {
    u = new URL(rawUrl);
  } catch {
    throw new Error("Invalid URL");
  }
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Unsupported protocol");
  const host = u.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    throw new Error("Private host blocked");
  }
  if (isIP(host)) {
    if (isPrivateIp(host)) throw new Error("Private IP blocked");
    return u.href;
  }
  const resolved = await lookup(host, { all: true });
  if (!resolved.length || resolved.some((r) => isPrivateIp(r.address))) {
    throw new Error("Private destination blocked");
  }
  return u.href;
}

async function safeFetch(rawUrl, options = {}, maxHops = 4) {
  let current = await assertSafePublicUrl(rawUrl);
  for (let hop = 0; hop <= maxHops; hop++) {
    const response = await fetch(current, {
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      ...options,
    });
    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (!loc) return { response, finalUrl: current };
      current = await assertSafePublicUrl(new URL(loc, current).href);
      continue;
    }
    return { response, finalUrl: current };
  }
  throw new Error("Too many redirects");
}

const decodeEntities = (s) =>
  s
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .trim();

export function parseWebVtt(vtt, maxChars = 2500) {
  if (!vtt || typeof vtt !== "string") return undefined;
  const lines = [];
  for (const raw of vtt.split(/\r?\n/)) {
    const clean = raw.replace(/<[^>]+>/g, "").trim();
    if (!clean || clean.includes("-->") || /^(WEBVTT|Kind:|Language:|NOTE\b)/i.test(clean) || /^\d+$/.test(clean)) {
      continue;
    }
    if (lines[lines.length - 1] !== clean) lines.push(clean);
  }
  const joined = lines.join(" ").trim();
  return joined ? joined.slice(0, maxChars) : undefined;
}

function findTikTokItemStruct(data) {
  if (!data || typeof data !== "object") return null;
  const scope = data.__DEFAULT_SCOPE__;
  if (scope && typeof scope === "object") {
    const detail = scope["webapp.video-detail"] ?? scope["webapp.reflow.video.detail"];
    const item = detail?.itemInfo?.itemStruct;
    if (item && typeof item === "object") return item;
  }
  if (data.ItemModule && typeof data.ItemModule === "object") {
    const first = Object.values(data.ItemModule)[0];
    if (first && typeof first === "object") return first;
  }
  return null;
}

export function extractTikTokHtml(html) {
  const rehydration = html.match(/<script[^>]+id=["']__UNIVERSAL_DATA_FOR_REHYDRATION__["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  const sigi = html.match(/<script[^>]+id=["']SIGI_STATE["'][^>]*>([\s\S]*?)<\/script>/i)?.[1];
  const rawJson = rehydration ?? sigi;
  if (!rawJson) return null;

  let parsed;
  try {
    parsed = JSON.parse(rawJson.trim());
  } catch {
    return null;
  }

  const item = findTikTokItemStruct(parsed);
  if (!item) return null;

  const desc = typeof item.desc === "string" && item.desc.trim() ? item.desc.trim() : undefined;
  const author =
    typeof item.author === "object"
      ? item.author.uniqueId || item.author.nickname
      : typeof item.author === "string"
        ? item.author
        : undefined;

  const poi = item.poi && typeof item.poi === "object" ? item.poi : null;
  const locationParts = [poi?.name, poi?.address, poi?.city].filter((x) => typeof x === "string" && x.trim());
  const location = locationParts.length ? [...new Set(locationParts)].join(", ") : undefined;

  const stickers = Array.isArray(item.stickersOnItem)
    ? item.stickersOnItem
        .flatMap((s) => (Array.isArray(s?.stickerText) ? s.stickerText : []))
        .filter((t) => typeof t === "string" && t.trim())
        .map((t) => t.trim())
    : [];

  const photos = Array.isArray(item.imagePost?.images)
    ? item.imagePost.images
        .map((img) => img?.imageURL?.urlList?.[0] ?? img?.displayImage?.urlList?.[0])
        .filter((u) => typeof u === "string" && /^https?:\/\//i.test(u))
        .slice(0, 12)
    : [];

  const cover =
    photos[0] ??
    item.video?.originCover ??
    item.video?.cover ??
    item.video?.dynamicCover;

  const subtitleInfos = Array.isArray(item.video?.subtitleInfos) ? item.video.subtitleInfos : [];
  const preferredSub =
    subtitleInfos.find((s) => typeof s?.LanguageCodeName === "string" && s.LanguageCodeName.startsWith("en") && s.Url) ??
    subtitleInfos.find((s) => typeof s?.LanguageCodeName === "string" && s.LanguageCodeName.startsWith("es") && s.Url) ??
    subtitleInfos.find((s) => s?.Url);

  return {
    description: desc,
    author: typeof author === "string" ? author : undefined,
    image: typeof cover === "string" && /^https?:\/\//i.test(cover) ? cover : undefined,
    photos: photos.length > 1 ? photos : undefined,
    location,
    stickers: stickers.length ? [...new Set(stickers)].join(" | ").slice(0, 600) : undefined,
    subtitleUrl: typeof preferredSub?.Url === "string" && /^https?:\/\//i.test(preferredSub.Url) ? preferredSub.Url : undefined,
  };
}

export function extractHtmlMeta(html, baseUrl) {
  const chunk = html.slice(0, MAX_BYTES);
  const meta = (name) => {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']+)["']`, "i").exec(chunk)?.[1];
    const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${name}["']`, "i").exec(chunk)?.[1];
    const val = a ?? b;
    return val ? decodeEntities(val) : undefined;
  };

  const rawTitle = meta("og:title") ?? meta("twitter:title") ?? chunk.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1];
  const title = rawTitle ? decodeEntities(rawTitle).slice(0, 200) : undefined;
  const description = (meta("og:description") ?? meta("description") ?? meta("twitter:description"))?.slice(0, 600);
  const siteName = meta("og:site_name")?.slice(0, 100);

  let image;
  const rawImg = meta("og:image:secure_url") ?? meta("og:image") ?? meta("twitter:image");
  if (rawImg) {
    try {
      const resolved = new URL(rawImg, baseUrl);
      if (resolved.protocol === "http:" || resolved.protocol === "https:") image = resolved.href;
    } catch {
      image = undefined;
    }
  }

  const hints = {};
  const ldBlocks = [...chunk.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  for (const [, rawJson] of ldBlocks.slice(0, 4)) {
    try {
      const parsed = JSON.parse(rawJson.trim());
      const nodes = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.["@graph"]) ? parsed["@graph"] : [parsed];
      for (const n of nodes) {
        if (!n || typeof n !== "object") continue;
        if (!hints.brand && typeof n.brand === "string") hints.brand = n.brand;
        if (!hints.brand && typeof n.brand?.name === "string") hints.brand = n.brand.name;
        const offers = Array.isArray(n.offers) ? n.offers[0] : n.offers;
        if (!hints.price && offers?.price) {
          hints.price = [offers.price, offers.priceCurrency].filter(Boolean).join(" ");
        }
        if (!hints.cuisine && n.servesCuisine) {
          hints.cuisine = Array.isArray(n.servesCuisine) ? n.servesCuisine[0] : String(n.servesCuisine);
        }
        if (!hints.address && n.address) {
          if (typeof n.address === "string") hints.address = n.address;
          else if (typeof n.address === "object") {
            hints.address = [n.address.streetAddress, n.address.addressLocality, n.address.addressCountry].filter(Boolean).join(", ");
          }
        }
        if (hints.lat == null && n.geo?.latitude != null && n.geo?.longitude != null) {
          const lat = Number(n.geo.latitude);
          const lng = Number(n.geo.longitude);
          if (Number.isFinite(lat) && Number.isFinite(lng)) {
            hints.lat = lat;
            hints.lng = lng;
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }

  return { title, description, image, siteName, hints: Object.keys(hints).length ? hints : undefined };
}

async function fetchImageAsDataUrl(imageUrl, referer) {
  if (!imageUrl) return undefined;
  try {
    const { response } = await safeFetch(imageUrl, {
      headers: {
        "User-Agent": BROWSER_UA,
        ...(referer ? { Referer: referer } : {}),
      },
    });
    if (!response.ok) return undefined;
    const ct = (response.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(ct)) return undefined;
    const lenHeader = Number(response.headers.get("content-length") ?? "0");
    if (lenHeader > MAX_IMAGE_BYTES) return undefined;
    const buf = Buffer.from(await response.arrayBuffer());
    if (buf.length === 0 || buf.length > MAX_IMAGE_BYTES) return undefined;
    return `data:${ct};base64,${buf.toString("base64")}`;
  } catch {
    return undefined;
  }
}

function isTikTokHost(rawUrl) {
  try {
    const h = new URL(rawUrl).hostname.toLowerCase();
    return h === "tiktok.com" || h.endsWith(".tiktok.com");
  } catch {
    return false;
  }
}

async function handleTikTok(rawUrl) {
  let tt = null;
  let finalUrl = rawUrl;

  try {
    const { response, finalUrl: resolved } = await safeFetch(rawUrl, {
      headers: { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9" },
    });
    finalUrl = resolved;
    if (response.ok) {
      const html = (await response.text()).slice(0, MAX_BYTES);
      tt = extractTikTokHtml(html);
    }
  } catch {
    tt = null;
  }

  let subtitles;
  if (tt?.subtitleUrl) {
    try {
      const { response } = await safeFetch(tt.subtitleUrl, { headers: { "User-Agent": BROWSER_UA } });
      if (response.ok) {
        subtitles = parseWebVtt(await response.text());
      }
    } catch {
      subtitles = undefined;
    }
  }

  let oembed = {};
  if (!tt?.description || !tt?.image || !tt?.author) {
    try {
      const oeRes = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(finalUrl)}`, {
        signal: AbortSignal.timeout(5000),
      });
      if (oeRes.ok) {
        const d = await oeRes.json();
        oembed = {
          title: d.title || undefined,
          author: d.author_name || d.author_unique_id || undefined,
          image: d.thumbnail_url || undefined,
        };
      }
    } catch {
      oembed = {};
    }
  }

  const image = tt?.image ?? oembed.image;
  const thumbnailDataUrl = await fetchImageAsDataUrl(image, "https://www.tiktok.com/");
  const description = tt?.description ?? oembed.title;
  const author = tt?.author ?? oembed.author;

  if (!description && !author && !image && !subtitles && !tt?.photos?.length) {
    return { ok: false };
  }

  return {
    ok: true,
    title: description?.slice(0, 80),
    description,
    author,
    image: thumbnailDataUrl ?? image,
    photos: tt?.photos,
    subtitles,
    stickers: tt?.stickers,
    hints: tt?.location ? { address: tt.location } : undefined,
  };
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");

  const q = new URL(req.url ?? "", "http://localhost").searchParams;
  const rawUrl = q.get("url") ?? "";
  if (!rawUrl) return res.status(400).json({ ok: false, error: "Missing url" });

  try {
    await assertSafePublicUrl(rawUrl);
    if (isTikTokHost(rawUrl)) {
      return res.status(200).json(await handleTikTok(rawUrl));
    }

    const { response, finalUrl } = await safeFetch(rawUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; GuardadosPreview/1.0)",
        "Accept-Language": "en-US,en;q=0.9,es;q=0.8",
      },
    });
    if (!response.ok) return res.status(200).json({ ok: false });
    const ct = response.headers.get("content-type") ?? "";
    if (!ct.includes("text/html") && !ct.includes("application/xhtml")) return res.status(200).json({ ok: false });
    const html = (await response.text()).slice(0, MAX_BYTES);
    const meta = extractHtmlMeta(html, finalUrl);
    const dataImg = await fetchImageAsDataUrl(meta.image, finalUrl);
    return res.status(200).json({ ok: true, ...meta, image: dataImg ?? meta.image });
  } catch {
    return res.status(200).json({ ok: false });
  }
}
