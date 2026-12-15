import { safeLink } from "./product";
import { fetchTikTokPreview, isTikTok } from "./tiktok";

export interface LinkPreview {
  title?: string;
  description?: string;
  author?: string;
  thumbnail?: string;
  photos?: string[];
  subtitles?: string;
  stickers?: string;
  hints?: {
    brand?: string;
    price?: string;
    cuisine?: string;
    address?: string;
    lat?: number;
    lng?: number;
  };
}

function safeImageSrc(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  if (/^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(v)) return v;
  return safeLink(v);
}

/**
 * Fetches public metadata for a saved URL with zero database or user credentials.
 * - First tries the stateless /api/preview helper (extracts TikTok subtitles, carousels,
 *   POI location, stickers, and non-expiring base64 thumbnail, or OpenGraph + JSON-LD for webpages).
 * - If /api/preview is unavailable (e.g. pure static hosting) and the URL is TikTok, falls
 *   back directly to TikTok's public oEmbed endpoint in the browser.
 */
export async function fetchLinkPreview(url: string): Promise<LinkPreview> {
  try {
    if (typeof location !== "undefined") {
      const res = await fetch(`/api/preview?url=${encodeURIComponent(url)}`, {
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok && (res.headers.get("content-type") ?? "").includes("application/json")) {
        const d = (await res.json()) as Record<string, unknown>;
        if (d.ok === true) {
          const photos = Array.isArray(d.photos)
            ? d.photos.map((p) => safeLink(typeof p === "string" ? p : undefined)).filter((p): p is string => !!p)
            : undefined;
          return {
            title: typeof d.title === "string" ? d.title : undefined,
            description: typeof d.description === "string" ? d.description : undefined,
            author: typeof d.author === "string" ? d.author : typeof d.siteName === "string" ? d.siteName : undefined,
            thumbnail: safeImageSrc(d.image),
            photos: photos?.length ? photos : undefined,
            subtitles: typeof d.subtitles === "string" ? d.subtitles : undefined,
            stickers: typeof d.stickers === "string" ? d.stickers : undefined,
            hints: d.hints && typeof d.hints === "object" ? (d.hints as LinkPreview["hints"]) : undefined,
          };
        }
      }
    }
  } catch {
    // Fall back to direct TikTok oEmbed below when /api/preview is unavailable.
  }

  if (isTikTok(url)) {
    const tt = await fetchTikTokPreview(url);
    return {
      title: tt.title,
      description: tt.title,
      author: tt.author,
      thumbnail: tt.thumbnail,
    };
  }
  return {};
}
