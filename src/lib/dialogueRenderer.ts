import { createElevenLabs } from "./elevenlabsClient.js";
import type { AgentConfig } from "../config/agents.js";
import type { DialogueScript } from "./scriptGenerator.js";

export interface TranscriptSegment {
  readonly speaker: string;
  readonly text: string;
  readonly startTime: number;
  readonly endTime: number;
  readonly color: string;
}

export interface RenderedDialogue {
  readonly audioBase64: string;
  readonly segments: readonly TranscriptSegment[];
}

export async function renderDialogue(
  script: DialogueScript,
  agents: readonly AgentConfig[],
): Promise<RenderedDialogue> {
  const client = createElevenLabs();

  const agentsByName = new Map(agents.map((a) => [a.name, a]));

  const inputs = script.lines.map((line) => {
    const agent = agentsByName.get(line.speaker);
    if (!agent) {
      throw new Error(`No agent config for speaker "${line.speaker}".`);
    }
    return { text: line.text, voiceId: agent.voiceId };
  });

  const response = await client.textToDialogue.convertWithTimestamps({
    inputs,
    outputFormat: "mp3_44100_128",
  });

  const segments: TranscriptSegment[] = response.voiceSegments.map((seg) => {
    const lineIndex = seg.dialogueInputIndex;
    const line = script.lines[lineIndex];
    const agent = line ? agentsByName.get(line.speaker) : undefined;

    return {
      speaker: line?.speaker ?? "Unknown",
      text: line?.text ?? "",
      startTime: seg.startTimeSeconds,
      endTime: seg.endTimeSeconds,
      color: agent?.color ?? "#999999",
    };
  });

  return {
    audioBase64: response.audioBase64,
    segments,
  };
}
