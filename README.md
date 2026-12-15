# Guardados

**A 100% local-first mobile PWA for saving, organizing, mapping, and sharing links, TikToks, places, products, and ideas.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5%2B-3178C6.svg)](tsconfig.json)
[![Local-First](https://img.shields.io/badge/Storage-IndexedDB%20(100%25%20Local)-2E7D32.svg)](#privacy--architecture)

**Zero accounts. Zero passwords. Zero hosted databases.**  
Everything you save lives privately on your own phone or browser (**IndexedDB**), with full **JSON Export / Import** and **Bring-Your-Own-Key (BYOK)** AI enrichment powered by **OpenAI**, **Google Gemini**, or **Anthropic**.

---

## Why Guardados?

Most bookmark apps lock your links behind accounts, subscriptions, or remote servers. Guardados flips that model:

| Feature | How it works |
| --- | --- |
| **Private local storage** | All cards, notes, thumbnails, and custom categories stay inside your device's **IndexedDB**, with automatic image compression to keep mobile storage light. |
| **Mobile-first quick save** | Save straight from **TikTok** or any app via the Android Share Sheet, a 3-step **iPhone Shortcut** (with optional note prompt), or a 1-click **Desktop Bookmarklet**. |
| **BYOK Vision AI** | Connect your own **OpenAI**, **Gemini**, or **Anthropic** key in Settings. Your device sends link metadata, subtitles, and cover/carousel images directly to your chosen provider. |
| **In-browser video slicing** | If a video lacks a helpful caption, attach the video file on your phone—Guardados slices 6 frames locally via `<video>` + `<canvas>` (no server, no `ffmpeg`) so your AI can read on-screen places and products. |
| **Your own categories** | 13 ready-made lists (restaurants, travel, recipes, wishlist…) that you can rename, recolor, reorder, restyle or delete — and add as many of your own as you want, each with the look you pick (grid, places with map, trips, shop, watchlist). Deleting a list never loses cards: they go back to the Inbox. |
| **Flashcards & JSON backup** | Share any card as a 1080×1920 story PNG, share filtered lists as readable text, or export/import JSON backups anytime. |

---

## Quick Start

```bash
git clone https://github.com/Alejandro-M-s/My-saved-list.git
cd My-saved-list
npm install
npm run dev
```

Open `http://localhost:5173`. Sample cards are included so you can explore every view immediately and clear them in one click from **Home**.

### Verification

```bash
npm run typecheck
npm test
npm run build
```

---

## Deploy on Vercel (Zero Config)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Import it in [Vercel](https://vercel.com/new) (Framework Preset: **Vite**, Build Command: `npm run build`, Output Directory: `dist`).
3. **No environment variables needed.** Every visitor uses their own device storage and their own AI key.

On Vercel, the stateless [`api/preview.js`](api/preview.js) helper automatically runs alongside the frontend to extract public TikTok metadata (caption, author, subtitles, location POI, carousel slides, and cover) and OpenGraph / JSON-LD tags for regular webpages—storing zero data on the server.

---

## Saving Links & TikToks

See [docs/saving-tiktoks.md](docs/saving-tiktoks.md) for step-by-step instructions covering:
- **iPhone / iPad**: install to the Home Screen and use *Paste link from clipboard*, or use a 3-step Apple Shortcut in Safari (iOS keeps Safari and Home Screen storage separate, so pick one).
- **Android**: Installing the PWA to use the native **Share → Guardados** menu.
- **Desktop**: Dragging the **+ Save to Guardados** bookmarklet to your bookmarks bar.

---

## Privacy & Architecture

- **Zero shared database**: No user accounts, no login screens, and no external storage.
- **Direct BYOK AI calls**: Your OpenAI, Gemini, or Anthropic key stays strictly in your browser's `localStorage`.
- **Stateless preview**: [`api/preview.js`](api/preview.js) blocks private/loopback IPs (SSRF protection), reads public metadata in memory, and returns it immediately without logging or storing user data.
- **Compact mobile storage**: Cached thumbnails are resized and compressed in-browser (`WebP`/`JPEG`), and raw video files are never saved to IndexedDB.

---

## Project Structure

```text
api/
  preview.js          Stateless, SSRF-safe link & TikTok metadata extractor
docs/
  saving-tiktoks.md   Mobile (iPhone Shortcut, Android) & Desktop quick-save guide
public/
  privacidad/         Static privacy policy page
src/
  data/               Category taxonomy, TypeScript models, and sample cards
  lib/                IndexedDB store, JSON backup, BYOK AI, media compression & video slicing
  views/              Home, Category, Item, Add, Map, Search, Settings, Share sheets
```

## License

[MIT](LICENSE)
