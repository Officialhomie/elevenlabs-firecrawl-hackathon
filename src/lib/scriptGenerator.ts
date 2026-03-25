import type { AgentConfig } from "../config/agents.js";
import type { ResearchResult } from "./researcher.js";
import { generateJSON } from "./llmAdapter.js";

export interface DialogueLine {
  readonly speaker: string;
  readonly text: string;
}

export interface DialogueScript {
  readonly title: string;
  readonly lines: readonly DialogueLine[];
}

function buildSystemPrompt(agents: readonly AgentConfig[]): string {
  const agentDescriptions = agents
    .map((a) => `- ${a.name} (${a.role}): ${a.personality}`)
    .join("\n");

  return `You are a script writer for "RoundTable," a multi-agent discussion show.
You write structured dialogue scripts between exactly 3 specialists.

The speakers:
${agentDescriptions}

Rules:
- Each line must be attributed to exactly one speaker by name: ${agents.map((a) => a.name).join(", ")}
- ${agents[0]!.name} opens the discussion by framing the topic and closes with a summary
- ${agents[1]!.name} challenges assumptions, demands evidence, identifies risks
- ${agents[2]!.name} offers practical insights and actionable recommendations
- The discussion should feel natural and substantive, not stiff or robotic
- Target 12-18 lines total (keeps audio under 3 minutes)
- Each line should be 1-3 sentences (20-80 words)
- Speakers should directly respond to and challenge each other
- Reference specific facts from the research material when available
- Do NOT use markdown formatting, asterisks, or special characters in dialogue text

Respond with ONLY a JSON object in this exact format:
{
  "title": "A short descriptive title for this discussion",
  "lines": [
    {"speaker": "Name", "text": "What they say"},
    ...
  ]
}`;
}

function buildUserPrompt(
  topic: string,
  research: ResearchResult,
): string {
  const sourcesFormatted = research.sources
    .map((s) => `- ${s.title} (${s.url})`)
    .join("\n");

  return `Topic: ${topic}

Research findings:
${research.rawContent || "No web research available. Use your general knowledge."}

Sources consulted:
${sourcesFormatted || "None available."}

Generate the discussion script as JSON.`;
}

export async function generateScript(
  topic: string,
  research: ResearchResult,
  agents: readonly AgentConfig[],
): Promise<DialogueScript> {
  const systemPrompt = buildSystemPrompt(agents);
  const userPrompt = buildUserPrompt(topic, research);

  const result = await generateJSON<DialogueScript>(systemPrompt, userPrompt);

  // Validate structure
  if (!result.title || !Array.isArray(result.lines) || result.lines.length === 0) {
    throw new Error("LLM returned an invalid dialogue script structure.");
  }

  const validNames = new Set(agents.map((a) => a.name));
  for (const line of result.lines) {
    if (!validNames.has(line.speaker)) {
      throw new Error(
        `LLM used unknown speaker "${line.speaker}". Expected one of: ${[...validNames].join(", ")}`,
      );
    }
  }

  return result;
}
