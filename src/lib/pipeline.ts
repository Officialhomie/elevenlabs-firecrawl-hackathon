import { v4 as uuidv4 } from "uuid";
import { loadAgents } from "../config/agents.js";
import { researchTopic } from "./researcher.js";
import { generateScript } from "./scriptGenerator.js";
import { renderDialogue, type TranscriptSegment } from "./dialogueRenderer.js";
import type { ResearchSource } from "./researcher.js";

export type PipelineStage =
  | "researching"
  | "generating"
  | "rendering"
  | "complete"
  | "error";

export interface PipelineEvent {
  readonly stage: PipelineStage;
  readonly message: string;
}

export interface RoundTableResult {
  readonly id: string;
  readonly topic: string;
  readonly title: string;
  readonly audioBase64: string;
  readonly transcript: readonly TranscriptSegment[];
  readonly sources: readonly ResearchSource[];
}

export async function runPipeline(
  topic: string,
  onProgress: (event: PipelineEvent) => void,
): Promise<RoundTableResult> {
  const id = uuidv4();
  const agents = loadAgents();

  // Stage 1: Research
  onProgress({ stage: "researching", message: "Searching the web for context..." });
  const research = await researchTopic(topic);
  onProgress({
    stage: "researching",
    message: `Found ${research.sources.length} sources. Analyzing...`,
  });

  // Stage 2: Script generation
  onProgress({ stage: "generating", message: "Writing the discussion script..." });
  const script = await generateScript(topic, research, agents);
  onProgress({
    stage: "generating",
    message: `Script ready: "${script.title}" (${script.lines.length} lines)`,
  });

  // Stage 3: Audio rendering
  onProgress({ stage: "rendering", message: "Rendering multi-voice audio..." });
  const rendered = await renderDialogue(script, agents);
  onProgress({ stage: "complete", message: "Discussion is ready." });

  return {
    id,
    topic,
    title: script.title,
    audioBase64: rendered.audioBase64,
    transcript: rendered.segments,
    sources: research.sources,
  };
}
