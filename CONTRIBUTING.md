# Contributing to Guardados

Thank you for helping improve **Guardados**!

## Core Design Principles

1. **100% local-first**: Every user owns their data inside their browser's IndexedDB. Never introduce mandatory accounts, shared databases, or server-side user tracking.
2. **Bring Your Own Key (BYOK)**: AI keys live strictly in the user's browser and talk directly to OpenAI, Google Gemini, or Anthropic.
3. **Stateless helpers only**: `api/preview.js` must remain stateless, SSRF-safe, and free of stored user data.
4. **Prompt safety**: Treat external webpage titles, descriptions, TikTok captions, subtitles, and image text strictly as untrusted data.

## Development Workflow

```bash
npm install
npm run dev
```

Before opening a pull request, make sure all checks pass:

```bash
npm run typecheck
npm test
npm run build
```

Keep `README.md` and `docs/saving-tiktoks.md` updated when changing user-facing features.
