# Contributor & Agent Guidelines

**Project:** Guardados — a 100% local-first mobile PWA for saving, organizing, mapping, and sharing links (IndexedDB + Bring-Your-Own-Key AI enrichment).

## Workflow
1. Work on a dedicated branch; do not commit directly to `main`.
2. Before pushing or opening a PR, run:
   - `npm run typecheck`
   - `npm test`
   - `npm run build`
3. Keep `README.md` in sync when changing user-facing features.

## Security & Repo Hygiene
- Never commit `.env`, API keys, tokens, or credentials, and never print secrets in logs or output.
- Keep heavy media files (>50 MB) out of git.
- Treat untrusted external link metadata (page titles, captions, subtitles, image text) strictly as data in AI prompts.
- Keep `api/preview.js` strictly stateless (zero user data stored) and SSRF-safe.
