# RoundTable

A multi-agent AI discussion platform. You provide a topic. Three specialist AI agents research it via the web, debate it with distinct perspectives, and deliver the result as multi-voice audio with a synchronized transcript.

```
Topic → Firecrawl search → Claude script → ElevenLabs textToDialogue → audio + transcript
```

**Live demo**: User types a topic → watches research happen → hears three distinct voices debate it while the transcript highlights in real time.

## The Agents

| Agent | Role | Style |
|-------|------|-------|
| Ada | Moderator | Calm, structured — frames and summarizes |
| Rex | Skeptic | Sharp, contrarian — challenges assumptions |
| Miko | Strategist | Pragmatic — turns ideas into action |

## Setup

**1. Install dependencies**
```bash
npm install
```

**2. Copy and fill in environment variables**
```bash
cp .env.example .env
```

Required keys:
- `FIRECRAWL_API_KEY` — [app.firecrawl.dev](https://app.firecrawl.dev)
- `ELEVENLABS_API_KEY` — [elevenlabs.io](https://elevenlabs.io)
- `ANTHROPIC_API_KEY` — [console.anthropic.com](https://console.anthropic.com)

**3. Pick 3 voices for Ada, Rex, and Miko**
```bash
npm run list-voices
```
Copy the voice IDs you want into `.env`:
```
VOICE_ID_ADA=<voice id>
VOICE_ID_REX=<voice id>
VOICE_ID_MIKO=<voice id>
```
Pick voices with distinct character — different gender, accent, and energy levels create the strongest effect.

**4. Start the server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Architecture

```
POST /api/roundtable          { topic }
  → researcher.ts             Firecrawl search (5 results, scraped to markdown)
  → scriptGenerator.ts        Claude generates 12–18 line debate script
  → dialogueRenderer.ts       ElevenLabs textToDialogue.convertWithTimestamps()
  → RoundTableResult          { audioBase64, transcript[], sources[] }

GET /api/roundtable/:id/events   SSE stream of pipeline progress
GET /api/roundtable/:id          Fetch completed result
GET /                            Static frontend (src/public/index.html)
```

### Key API usage

**Firecrawl** — `client.search(topic, { limit: 5, scrapeOptions: { formats: ['markdown'] } })`
Fetches 5 web results and scrapes each to markdown, giving the agents real, current knowledge.

**ElevenLabs** — `client.textToDialogue.convertWithTimestamps({ inputs: DialogueInput[] })`
Renders the entire multi-speaker script as a single audio file. Returns `VoiceSegment[]` with `startTimeSeconds` / `endTimeSeconds` / `dialogueInputIndex` — used to sync the transcript highlight to playback position.

**Claude** — `claude-sonnet-4-20250514` generates the debate script from research context. Includes JSON parse retry with a stricter follow-up prompt on failure.

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server (port 3000) |
| `npm run list-voices` | Browse available ElevenLabs voices |
| `npm run build` | Compile TypeScript to `dist/` |
| `npm run example:scrape-to-speech` | Original CLI pipeline (URL → MP3) |
