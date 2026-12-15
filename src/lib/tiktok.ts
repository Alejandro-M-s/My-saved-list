/** Saca el primer enlace de lo que llega al compartir (TikTok a veces manda texto + enlace). */
export function extractUrl(...parts: (string | null | undefined)[]): string | null {
  for (const part of parts) {
    if (!part) continue;
    const m = part.match(/https?:\/\/[^\s"'<>]+/i);
    if (m) return m[0].replace(/[).,;]+$/, "");
  }
  return null;
}

export function isTikTok(url: string): boolean {
  try {
    const h = new URL(url).hostname;
    return h === "tiktok.com" || h.endsWith(".tiktok.com");
  } catch {
    return false;
  }
}

export interface TikTokPreview {
  title?: string;
  author?: string;
  thumbnail?: string;
}

/**
 * Datos públicos del vídeo (descripción, cuenta y portada) con el oEmbed de TikTok.
 * Si falla, la tarjeta se guarda igual y se puede completar después.
 */
export async function fetchTikTokPreview(url: string): Promise<TikTokPreview> {
  try {
    const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
    if (!res.ok) return {};
    const d = await res.json();
    return { title: d.title || undefined, author: d.author_name || d.author_unique_id, thumbnail: d.thumbnail_url };
  } catch {
    return {};
  }
}

/** Id numérico del vídeo si está en el enlace (tiktok.com/@cuenta/video/123…). */
export function videoIdFromUrl(url: string): string | null {
  return url.match(/\/(?:video|photo|v)\/(\d{8,})/)?.[1] ?? null;
}

/**
 * Id del vídeo para incrustarlo. Los enlaces cortos (vm.tiktok.com) no lo llevan,
 * así que se pregunta al oEmbed de TikTok, que devuelve el id del vídeo final.
 */
export async function resolveVideoId(url: string): Promise<string | null> {
  const direct = videoIdFromUrl(url);
  if (direct) return direct;
  try {
    const res = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`);
    if (!res.ok) return null;
    const d = await res.json();
    const id = d.embed_product_id ?? String(d.html ?? "").match(/data-video-id="(\d+)"/)?.[1];
    return id ? String(id) : null;
  } catch {
    return null;
  }
}
