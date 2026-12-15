import { productName } from "./product";
import type { Category, Item } from "../data/types";
import { shortPlace } from "./places";
import { PALETTE } from "./palette";

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Renders a vertical 1080×1920 story-size PNG flashcard. */
export async function renderFlashcard(item: Item, cat: Category): Promise<Blob> {
  const W = 1080;
  const H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  const bg = "#EDEFE9";
  const ink = "#1C221F";
  const [tint, tintInk] = PALETTE[cat.color] ?? PALETTE.new;

  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const x = 70;
  const y = 120;
  const cw = W - 140;
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.roundRect(x, y, cw, H - 240, 48);
  ctx.fill();

  const coverH = 820;
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, cw, coverH, [48, 48, 0, 0]);
  ctx.clip();
  const img = item.thumbnail ? await loadImage(item.thumbnail) : null;
  if (img) {
    const s = Math.max(cw / img.width, coverH / img.height);
    ctx.drawImage(img, x + (cw - img.width * s) / 2, y + (coverH - img.height * s) / 2, img.width * s, img.height * s);
  } else {
    const g = ctx.createLinearGradient(x, y, x + cw, y + coverH);
    g.addColorStop(0, tintInk);
    g.addColorStop(1, tint);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, cw, coverH);
  }
  ctx.restore();

  let ty = y + coverH + 70;
  const px = x + 60;
  const maxW = cw - 120;

  ctx.font = "600 34px Figtree, system-ui, sans-serif";
  const label = item.subcategory ? `${cat.name} · ${item.subcategory}` : cat.name;
  const lw = ctx.measureText(label).width + 44;
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.roundRect(px, ty - 40, lw, 58, 14);
  ctx.fill();
  ctx.fillStyle = tintInk;
  ctx.fillText(label, px + 22, ty);
  ty += 110;

  ctx.fillStyle = ink;
  ctx.font = "800 76px 'Bricolage Grotesque', system-ui, sans-serif";
  for (const l of wrap(ctx, item.title, maxW).slice(0, 3)) {
    ctx.fillText(l, px, ty);
    ty += 86;
  }

  const meta = [shortPlace(item), item.details.model ? productName(item.details) : undefined, item.details.price].filter(Boolean).join("  ·  ");
  if (meta) {
    ctx.font = "600 38px Figtree, system-ui, sans-serif";
    ctx.fillStyle = "#626B66";
    ctx.fillText(meta, px, ty + 10);
    ty += 80;
  }

  if (item.summary) {
    ctx.font = "400 38px Figtree, system-ui, sans-serif";
    ctx.fillStyle = "#3A423E";
    for (const l of wrap(ctx, item.summary, maxW).slice(0, 5)) {
      ctx.fillText(l, px, ty + 20);
      ty += 54;
    }
  }

  ctx.font = "500 30px Figtree, system-ui, sans-serif";
  ctx.fillStyle = "#8A928D";
  ctx.fillText(item.author ? `Saved from @${item.author}` : "Guardados", px, H - 190);
  return new Promise((r) => c.toBlob((b) => r(b!), "image/png"));
}

/** Shares the PNG flashcard via the native share sheet, or downloads it. */
export async function shareFlashcard(item: Item, cat: Category): Promise<"compartida" | "descargada"> {
  const blob = await renderFlashcard(item, cat);
  const file = new File([blob], `${item.title.slice(0, 40)}.png`, { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: item.title, text: item.url });
    return "compartida";
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return "descargada";
}
