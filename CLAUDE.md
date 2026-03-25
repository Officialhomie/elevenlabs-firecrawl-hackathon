# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Run the main script (pass a URL or rely on DEFAULT_SCRAPE_URL env var)
npm run example:scrape-to-speech https://example.com

# Build TypeScript to dist/
npm run build
```

No test runner is configured.

## Environment Setup

Copy `.env.example` to `.env` and populate:

- `FIRECRAWL_API_KEY` — Firecrawl web scraping API key
- `ELEVENLABS_API_KEY` — ElevenLabs TTS API key
- `ELEVENLABS_VOICE_ID` — ElevenLabs voice ID to use
- `DEFAULT_SCRAPE_URL` — (optional) fallback URL when none passed via CLI

## Architecture

This is a minimal Node.js/TypeScript CLI that converts a web page to an MP3 audio file:

```
URL → Firecrawl (scrape to markdown) → text extraction → ElevenLabs (TTS) → output/narration.mp3
```

**`src/lib/firecrawlClient.ts`** — wraps the Firecrawl API: creates the client and exposes `scrapeUrlToMarkdown(url)`. Uses `onlyMainContent: true` to strip nav/footer noise.

**`src/lib/elevenlabsClient.ts`** — wraps the ElevenLabs API: creates the client and exposes `textToSpeechMp3(text, voiceId)` returning a `Buffer`. Uses `eleven_multilingual_v2` model at 44.1kHz/128kbps MP3. Manually drains the `ReadableStream<Uint8Array>` returned by the SDK.

**`src/scripts/scrape-to-speech.ts`** — orchestrates the pipeline: reads CLI args/env vars, calls both clients, strips markdown formatting via `excerptForTts` (removes links/symbols, takes only the **first paragraph**, hard-caps at 2500 chars), writes MP3 to `output/narration.mp3` (created if absent).

## ESM / TypeScript Notes

- Project uses ESM (`"type": "module"`) with `NodeNext` module resolution.
- All local imports **must use `.js` extensions** (e.g. `../lib/firecrawlClient.js`) even though the source files are `.ts` — this is a NodeNext requirement.
- Run `.ts` files directly with `tsx` during development (no compile step needed). Use `npm run build` to emit to `dist/` for distribution.
