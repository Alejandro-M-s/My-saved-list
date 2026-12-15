import type { Item } from "../data/types";

/**
 * Local-only media utilities running inside the browser (zero server, zero ffmpeg).
 * - Compresses data-URL thumbnails to keep IndexedDB compact on mobile devices.
 * - Extracts evenly spaced frames from a user-selected video file using <video> + <canvas>.
 */

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function estimateItemsStorage(items: Item[]): { totalBytes: number; imageBytes: number; largeImages: number } {
  let totalBytes = 0;
  let imageBytes = 0;
  let largeImages = 0;
  for (const it of items) {
    const jsonSize = JSON.stringify(it).length;
    totalBytes += jsonSize;
    if (it.thumbnail?.startsWith("data:")) {
      imageBytes += it.thumbnail.length;
      if (it.thumbnail.length > 70_000) largeImages++;
    }
  }
  return { totalBytes, imageBytes, largeImages };
}

function encodeCanvas(canvas: HTMLCanvasElement, quality: number): string {
  const webp = canvas.toDataURL("image/webp", quality);
  if (webp.startsWith("data:image/webp")) return webp;
  return canvas.toDataURL("image/jpeg", quality);
}

/** Compresses a data-URL (or remote URL if CORS allows) to a lightweight thumbnail. */
export async function compressImageDataUrl(src: string, maxWidth = 480, quality = 0.76): Promise<string> {
  if (!src.startsWith("data:image/") || typeof document === "undefined") return src;
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) return resolve(src);
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = encodeCanvas(canvas, quality);
        resolve(compressed.length < src.length ? compressed : src);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/** Extracts `count` evenly spaced JPEG frames from a local video file directly in the browser. */
export async function extractVideoFrames(
  file: File,
  count = 6,
  maxWidth = 480,
): Promise<{ frames: string[]; cover: string }> {
  if (typeof document === "undefined" || typeof URL === "undefined") {
    throw new Error("Video frame extraction requires a browser environment.");
  }

  const objectUrl = URL.createObjectURL(file);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "auto";
  video.src = objectUrl;

  const waitEvent = (target: EventTarget, okEvent: string, timeoutMs = 15_000) =>
    new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup();
        reject(new Error("Timed out reading video."));
      }, timeoutMs);
      const onOk = () => {
        cleanup();
        resolve();
      };
      const onErr = () => {
        cleanup();
        reject(new Error("Could not decode this video format in the browser."));
      };
      const cleanup = () => {
        clearTimeout(timer);
        target.removeEventListener(okEvent, onOk);
        target.removeEventListener("error", onErr);
      };
      target.addEventListener(okEvent, onOk, { once: true });
      target.addEventListener("error", onErr, { once: true });
    });

  try {
    await waitEvent(video, "loadeddata");
    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 10;
    const vw = video.videoWidth || 480;
    const vh = video.videoHeight || 640;
    const scale = vw > maxWidth ? maxWidth / vw : 1;
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(vw * scale));
    canvas.height = Math.max(1, Math.round(vh * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable.");

    const frames: string[] = [];
    for (let k = 0; k < count; k++) {
      const t = Math.min(duration - 0.05, Math.max(0, (duration * (k + 0.5)) / count));
      video.currentTime = t;
      await waitEvent(video, "seeked", 8000);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      frames.push(canvas.toDataURL("image/jpeg", 0.78));
    }

    const cover = frames[Math.floor(frames.length / 2)] ?? frames[0];
    if (!cover) throw new Error("No frames could be extracted.");
    return { frames, cover };
  } finally {
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}
