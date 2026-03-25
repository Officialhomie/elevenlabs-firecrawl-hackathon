import { createFirecrawl } from "./firecrawlClient.js";

export interface ResearchSource {
  readonly url: string;
  readonly title: string;
  readonly snippet: string;
}

export interface ResearchResult {
  readonly summary: string;
  readonly sources: readonly ResearchSource[];
  readonly rawContent: string;
}

const MAX_RAW_CHARS = 8000;

export async function researchTopic(topic: string): Promise<ResearchResult> {
  const client = createFirecrawl();

  const response = await client.search(topic, {
    limit: 5,
    scrapeOptions: { formats: ["markdown"] },
  });

  // Search returns { web?: Array<SearchResultWeb | Document> }
  // When scrapeOptions are provided, results include Document fields (markdown, etc.)
  const results = response.web ?? [];

  if (results.length === 0) {
    return {
      summary: `No web results found for "${topic}".`,
      sources: [],
      rawContent: "",
    };
  }

  const sources: ResearchSource[] = results.map((r) => {
    const rec = r as Record<string, unknown>;
    return {
      url: ((rec.url as string) ?? ""),
      title: ((rec.title as string) ?? (rec.url as string) ?? "Untitled"),
      snippet: ((rec.markdown as string) ?? (rec.description as string) ?? "").slice(0, 200),
    };
  });

  const rawParts: string[] = [];
  let charCount = 0;
  for (const r of results) {
    const rec = r as Record<string, unknown>;
    const md = (rec.markdown as string | undefined)?.trim();
    if (!md) continue;
    const remaining = MAX_RAW_CHARS - charCount;
    if (remaining <= 0) break;
    rawParts.push(md.slice(0, remaining));
    charCount += rawParts[rawParts.length - 1]!.length;
  }

  const rawContent = rawParts.join("\n\n---\n\n");
  const summary = rawContent.slice(0, 2000);

  return { summary, sources, rawContent };
}
