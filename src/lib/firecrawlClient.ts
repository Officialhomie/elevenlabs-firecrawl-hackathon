import Firecrawl from "@mendable/firecrawl-js";

export function createFirecrawl(): Firecrawl {
  const apiKey = process.env.FIRECRAWL_API_KEY;
  if (!apiKey?.trim()) {
    throw new Error("FIRECRAWL_API_KEY is not set. Copy .env.example to .env and add your key.");
  }
  return new Firecrawl({ apiKey });
}

export async function scrapeUrlToMarkdown(url: string): Promise<string> {
  const client = createFirecrawl();
  const doc = await client.scrape(url, {
    formats: ["markdown"],
    onlyMainContent: true,
  });
  const md = doc.markdown?.trim();
  if (!md) {
    throw new Error("Scrape returned no markdown for this URL.");
  }
  return md;
}
