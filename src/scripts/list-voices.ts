import "dotenv/config";
import { createElevenLabs } from "../lib/elevenlabsClient.js";

async function main(): Promise<void> {
  const client = createElevenLabs();
  const response = await client.voices.getAll();
  const voices = response.voices;

  console.log(`Found ${voices.length} voices:\n`);

  for (const voice of voices) {
    const labels = voice.labels
      ? Object.entries(voice.labels)
          .map(([k, v]) => `${k}=${v}`)
          .join(", ")
      : "no labels";

    console.log(`  ${voice.name}`);
    console.log(`    ID: ${voice.voiceId}`);
    console.log(`    Labels: ${labels}`);
    console.log(`    Category: ${voice.category ?? "unknown"}`);
    console.log();
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
