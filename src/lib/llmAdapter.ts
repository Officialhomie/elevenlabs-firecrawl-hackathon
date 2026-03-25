import Anthropic from "@anthropic-ai/sdk";

let _client: Anthropic | null = null;

function getClient(): Anthropic {
  if (!_client) {
    const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY is not set. Add it to .env (see .env.example).",
      );
    }
    _client = new Anthropic({ apiKey });
  }
  return _client;
}

function extractJSON(raw: string): string {
  // Try fenced block first
  const fenced = raw.match(/```(?:json)?\s*\n?([\s\S]*?)```/);
  if (fenced) return fenced[1]!.trim();
  // Try finding outermost { }
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start !== -1 && end > start) return raw.slice(start, end + 1);
  return raw.trim();
}

export async function generateJSON<T>(
  systemPrompt: string,
  userPrompt: string,
): Promise<T> {
  const client = getClient();

  // First attempt
  const message = await client.messages.create({
    model: "claude-sonnet-4-20250514",
    max_tokens: 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("LLM returned no text content.");
  }

  const raw = textBlock.text;
  const jsonStr = extractJSON(raw);

  try {
    return JSON.parse(jsonStr) as T;
  } catch {
    // Retry with stricter prompt
    const retryMessage = await client.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system: systemPrompt,
      messages: [
        { role: "user", content: userPrompt },
        { role: "assistant", content: raw },
        {
          role: "user",
          content:
            "Your response could not be parsed as JSON. Please respond with ONLY the raw JSON object, no markdown, no explanation, no code fences. Start your response with { and end with }.",
        },
      ],
    });

    const retryBlock = retryMessage.content.find((b) => b.type === "text");
    if (!retryBlock || retryBlock.type !== "text") {
      throw new Error("LLM retry returned no text content.");
    }

    const retryJSON = extractJSON(retryBlock.text);
    try {
      return JSON.parse(retryJSON) as T;
    } catch {
      throw new Error(
        `Failed to parse LLM JSON after retry. Raw:\n${retryBlock.text.slice(0, 500)}`,
      );
    }
  }
}
