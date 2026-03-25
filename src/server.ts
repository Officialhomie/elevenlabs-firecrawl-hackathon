import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  runPipeline,
  type PipelineEvent,
  type RoundTableResult,
} from "./lib/pipeline.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// In-memory session store
interface Session {
  readonly topic: string;
  events: PipelineEvent[];
  result: RoundTableResult | null;
  error: string | null;
  done: boolean;
  listeners: Array<(event: PipelineEvent) => void>;
}

const sessions = new Map<string, Session>();

// Start a new roundtable discussion
app.post("/api/roundtable", (req, res) => {
  const { topic } = req.body as { topic?: string };
  if (!topic?.trim()) {
    res.status(400).json({ error: "topic is required" });
    return;
  }

  const sessionId = crypto.randomUUID();
  const session: Session = {
    topic: topic.trim(),
    events: [],
    result: null,
    error: null,
    done: false,
    listeners: [],
  };
  sessions.set(sessionId, session);

  // Run pipeline in background
  runPipeline(session.topic, (event) => {
    session.events.push(event);
    for (const listener of session.listeners) {
      listener(event);
    }
  })
    .then((result) => {
      session.result = result;
      session.done = true;
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      session.error = message;
      session.done = true;
      const errorEvent: PipelineEvent = { stage: "error", message };
      session.events.push(errorEvent);
      for (const listener of session.listeners) {
        listener(errorEvent);
      }
    });

  res.json({ id: sessionId });
});

// SSE stream of pipeline progress
app.get("/api/roundtable/:id/events", (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: "session not found" });
    return;
  }

  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache",
    Connection: "keep-alive",
  });

  // Replay past events
  for (const event of session.events) {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
  }

  if (session.done) {
    res.write(`data: ${JSON.stringify({ stage: "done" })}\n\n`);
    res.end();
    return;
  }

  // Listen for new events
  const listener = (event: PipelineEvent) => {
    res.write(`data: ${JSON.stringify(event)}\n\n`);
    if (event.stage === "complete" || event.stage === "error") {
      res.write(`data: ${JSON.stringify({ stage: "done" })}\n\n`);
      res.end();
    }
  };
  session.listeners.push(listener);

  req.on("close", () => {
    const idx = session.listeners.indexOf(listener);
    if (idx >= 0) session.listeners.splice(idx, 1);
  });
});

// Fetch completed result
app.get("/api/roundtable/:id", (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) {
    res.status(404).json({ error: "session not found" });
    return;
  }
  if (session.error) {
    res.status(500).json({ error: session.error });
    return;
  }
  if (!session.result) {
    res.status(202).json({ status: "processing" });
    return;
  }
  res.json(session.result);
});

const PORT = parseInt(process.env.PORT || "3000", 10);
app.listen(PORT, () => {
  console.log(`RoundTable server running at http://localhost:${PORT}`);
});
