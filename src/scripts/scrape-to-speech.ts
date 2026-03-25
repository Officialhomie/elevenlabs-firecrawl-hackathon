import "dotenv/config";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { scrapeUrlToMarkdown } from "../lib/firecrawlClient.js";
import { textToSpeechMp3 } from "../lib/elevenlabsClient.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.join(__dirname, "../..");
const OUTPUT_DIR = path.join(projectRoot, "output");

/** Rough ElevenLabs-friendly cap; adjust if you use a model with different limits. */
const MAX_TTS_CHARS = 2500;

function excerptForTts(markdown: string): string {
  const noLinks = markdown.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
  const lighter = noLinks.replace(/[#*_`>|]/g, " ");
  const blocks = lighter
    .split(/\n\n+/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const first = blocks[0] ?? lighter.trim();
  const clipped = first.slice(0, MAX_TTS_CHARS).trim();
  return clipped || "No readable text found on this page.";
}

async function main(): Promise<void> {
  const url =
    process.argv[2]?.trim() ||
    process.env.DEFAULT_SCRAPE_URL?.trim() ||
    "";
  if (!url) {
    console.error(
      "Pass a URL as the first argument or set DEFAULT_SCRAPE_URL in .env (see .env.example).",
    );
    process.exit(1);
  }

  const voiceId = process.env.ELEVENLABS_VOICE_ID?.trim();
  if (!voiceId) {
    console.error("ELEVENLABS_VOICE_ID is not set. Add it to .env (see .env.example).");
    process.exit(1);
  }

  console.log("Scraping:", url);
  const md = await scrapeUrlToMarkdown(url);
  console.log("Markdown length:", md.length);

  const text = excerptForTts(md);
  console.log("TTS excerpt length:", text.length);

  console.log("Generating speech…");
  const audio = await textToSpeechMp3(text, voiceId);

  await mkdir(OUTPUT_DIR, { recursive: true });
  const outPath = path.join(OUTPUT_DIR, "narration.mp3");
  await writeFile(outPath, audio);
  console.log("Wrote", outPath);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
