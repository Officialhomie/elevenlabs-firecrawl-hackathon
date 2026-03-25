import { ElevenLabsClient } from "@elevenlabs/elevenlabs-js";

export function createElevenLabs(): ElevenLabsClient {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey?.trim()) {
    throw new Error("ELEVENLABS_API_KEY is not set. Copy .env.example to .env and add your key.");
  }
  return new ElevenLabsClient({ apiKey });
}

async function readableStreamToBuffer(stream: ReadableStream<Uint8Array>): Promise<Buffer> {
  const reader = stream.getReader();
  const chunks: Buffer[] = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value?.byteLength) chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}

/** Synthesizes speech as MP3 (44.1kHz, 128kbps). Returns raw bytes — write to disk or stream. */
export async function textToSpeechMp3(text: string, voiceId: string): Promise<Buffer> {
  const client = createElevenLabs();
  const stream = await client.textToSpeech.convert(voiceId, {
    text,
    modelId: "eleven_multilingual_v2",
    outputFormat: "mp3_44100_128",
  });
  return readableStreamToBuffer(stream);
}
