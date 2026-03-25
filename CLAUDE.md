# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Start development server (port 3000)
npm run dev

# Browse available ElevenLabs voices to configure agents
npm run list-voices

# Build TypeScript to dist/
npm run build

# Original CLI pipeline (still works)
npm run example:scrape-to-speech https://example.com
```

No test runner is configured.

## Environment Setup

Copy `.env.example` to `.env` and populate:

- `FIRECRAWL_API_KEY` — Firecrawl web scraping API key
- `ELEVENLABS_API_KEY` — ElevenLabs TTS API key
- `ANTHROPIC_API_KEY` — Anthropic Claude API key
- `VOICE_ID_ADA` / `VOICE_ID_REX` / `VOICE_ID_MIKO` — ElevenLabs voice IDs for the 3 agents (run `npm run list-voices` to browse)
- `PORT=3000` — HTTP server port
- `ELEVENLABS_VOICE_ID` — Legacy: used by the original `scrape-to-speech` CLI only

## Architecture

**RoundTable** — user submits a topic → web research → Claude generates a multi-agent debate script → ElevenLabs renders it as multi-voice audio with per-segment timestamps → browser plays audio with synchronized transcript highlighting.

```
POST /api/roundtable
  → Firecrawl search (5 results, scraped to markdown)  [researcher.ts]
  → Claude generates 12–18 line debate script           [scriptGenerator.ts + llmAdapter.ts]
  → ElevenLabs textToDialogue.convertWithTimestamps()   [dialogueRenderer.ts]
  → { audioBase64, transcript[], sources[] }

GET /api/roundtable/:id/events   SSE pipeline progress stream
GET /api/roundtable/:id          Fetch completed result
GET /                            Static frontend (src/public/index.html)
```

## Source Layout

```
src/
  config/
    agents.ts           — AgentConfig type + loadAgents() (reads voice IDs from env)
  lib/
    firecrawlClient.ts  — ORIGINAL: scrapeUrlToMarkdown()
    elevenlabsClient.ts — ORIGINAL: textToSpeechMp3() + createElevenLabs()
    researcher.ts       — researchTopic(): Firecrawl search → { rawContent, sources[] }
    llmAdapter.ts       — generateJSON<T>(): Anthropic Claude with JSON retry logic
    scriptGenerator.ts  — generateScript(): LLM prompt → DialogueScript
    dialogueRenderer.ts — renderDialogue(): textToDialogue.convertWithTimestamps() → { audioBase64, segments[] }
    pipeline.ts         — runPipeline(): orchestrates all stages, emits PipelineEvent callbacks
  scripts/
    scrape-to-speech.ts — ORIGINAL CLI: URL → MP3
    list-voices.ts      — Utility: print all ElevenLabs voices with IDs and labels
  public/
    index.html          — Single-page frontend (vanilla JS, no framework)
  server.ts             — Express server: API routes + static file serving
```

## Key API Details

**ElevenLabs `textToDialogue.convertWithTimestamps()`**
- Input: `DialogueInput[]` — `{ text: string, voiceId: string }` per line
- Output: `{ audioBase64: string, voiceSegments: VoiceSegment[] }`
- `VoiceSegment`: `{ voiceId, startTimeSeconds, endTimeSeconds, dialogueInputIndex }` — `dialogueInputIndex` maps back to the input line index, enabling transcript sync

**Firecrawl `client.search()`**
- Returns `SearchData` with `web?: Array<SearchResultWeb | Document>`
- When `scrapeOptions: { formats: ['markdown'] }` is passed, results include `Document.markdown`
- Access via `response.web` (not `response.data`)

**Claude LLM adapter**
- Model: `claude-sonnet-4-20250514`
- Parses JSON from fenced block or bare `{ }` extraction
- On parse failure: retries with a stricter follow-up message in the same conversation

## ESM / TypeScript Notes

- Project uses ESM (`"type": "module"`) with `NodeNext` module resolution.
- All local imports **must use `.js` extensions** (e.g. `../lib/firecrawlClient.js`) even though source files are `.ts`.
- Run `.ts` files directly with `tsx` during development. Use `npm run build` to emit to `dist/`.
