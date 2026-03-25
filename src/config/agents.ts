export interface AgentConfig {
  readonly name: string;
  readonly role: string;
  readonly voiceId: string;
  readonly personality: string;
  readonly color: string;
}

function requireEnv(key: string): string {
  const val = process.env[key]?.trim();
  if (!val) {
    throw new Error(`${key} is not set. Add it to .env (see .env.example).`);
  }
  return val;
}

export function loadAgents(): readonly AgentConfig[] {
  return [
    {
      name: "Ada",
      role: "Moderator",
      voiceId: requireEnv("VOICE_ID_ADA"),
      personality:
        "Calm and structured. Frames the discussion, asks probing follow-up questions, and delivers the closing summary. Keeps things focused.",
      color: "#6EC1E4",
    },
    {
      name: "Rex",
      role: "Skeptic",
      voiceId: requireEnv("VOICE_ID_REX"),
      personality:
        "Sharp and contrarian. Challenges assumptions, demands evidence, identifies risks and flaws. Plays devil's advocate.",
      color: "#E86452",
    },
    {
      name: "Miko",
      role: "Strategist",
      voiceId: requireEnv("VOICE_ID_MIKO"),
      personality:
        "Pragmatic and forward-looking. Turns analysis into actionable insights, practical recommendations, and concrete next steps.",
      color: "#5ECE7B",
    },
  ] as const;
}
