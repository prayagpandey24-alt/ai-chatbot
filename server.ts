import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { createServer as createViteServer } from "vite";
import {
  formatGeminiError,
  GEMINI_MODEL,
  isGeminiConfigured,
  streamChatResponse,
} from "./server/gemini.ts";
import {
  clearAllConversations,
  deleteConversation,
  getConversation,
  getSettings,
  listConversations,
  saveSettings,
  updateConversationMeta,
  upsertConversation,
} from "./server/storage.ts";
import type { ChatMessage, Conversation, LanguageMode, ResponseTone } from "./server/types.ts";

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: isGeminiConfigured(),
    model: GEMINI_MODEL,
    storage: "persistent-json",
  });
});

app.get("/api/conversations", (_req, res) => {
  try {
    const conversations = listConversations();
    res.json({ conversations });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to load chats." });
  }
});

app.post("/api/conversations", (req, res) => {
  try {
    const body = req.body as Partial<Conversation>;
    if (!body || typeof body.id !== "string" || !VALID_ID_RE.test(body.id)) {
      res.status(400).json({ error: "Invalid conversation ID." });
      return;
    }
    if (!Array.isArray(body.messages)) {
      res.status(400).json({ error: "Messages must be an array." });
      return;
    }
    const now = new Date().toISOString();
    const saved = upsertConversation({
      id: body.id,
      title: typeof body.title === "string" ? body.title : "New Chat",
      createdAt: typeof body.createdAt === "string" ? body.createdAt : now,
      updatedAt: typeof body.updatedAt === "string" ? body.updatedAt : now,
      messages: body.messages as ChatMessage[],
    });
    res.status(201).json({ conversation: saved });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to save chat." });
  }
});

app.patch("/api/conversations/:id", (req, res) => {
  try {
    const { id } = req.params;
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: "Invalid conversation ID." });
      return;
    }
    const body = req.body as { title?: string; messages?: ChatMessage[] };
    const existing = getConversation(id);
    if (!existing) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    const updated = updateConversationMeta(id, {
      ...(typeof body.title === "string" ? { title: body.title } : {}),
      ...(Array.isArray(body.messages) ? { messages: body.messages } : {}),
      updatedAt: new Date().toISOString(),
    });
    res.json({ conversation: updated });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to update chat." });
  }
});

app.delete("/api/conversations/:id", (req, res) => {
  try {
    const { id } = req.params;
    if (!VALID_ID_RE.test(id)) {
      res.status(400).json({ error: "Invalid conversation ID." });
      return;
    }
    const removed = deleteConversation(id);
    if (!removed) {
      res.status(404).json({ error: "Conversation not found." });
      return;
    }
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to delete chat." });
  }
});

app.delete("/api/conversations", (_req, res) => {
  try {
    clearAllConversations();
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Failed to clear chats." });
  }
});

app.get("/api/preferences", (_req, res) => {
  try {
    res.json(getSettings());
  } catch (err) {
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : "Failed to read preferences." });
  }
});

app.put("/api/preferences", (req, res) => {
  try {
    const updated = saveSettings(req.body ?? {});
    res.json(updated);
  } catch (err) {
    res
      .status(500)
      .json({ error: err instanceof Error ? err.message : "Failed to save preferences." });
  }
});

app.post("/api/chat", async (req, res) => {
  const body = req.body as {
    messages?: unknown;
    tone?: ResponseTone;
    languageMode?: LanguageMode;
  };

  if (!Array.isArray(body?.messages) || body.messages.length === 0) {
    res.status(400).json({ error: "At least one message is required." });
    return;
  }

  const sanitizedMessages: ChatMessage[] = [];
  for (const item of body.messages.slice(-50)) {
    if (!item || typeof item !== "object") continue;
    const msg = item as Partial<ChatMessage>;
    if (msg.role !== "user" && msg.role !== "assistant") continue;
    if (typeof msg.content !== "string") continue;
    const trimmed = msg.content.trim();
    if (!trimmed) continue;
    if (trimmed.length > 32000) {
      res.status(400).json({ error: "Message exceeds maximum allowed length (32,000 characters)." });
      return;
    }
    sanitizedMessages.push({
      id: typeof msg.id === "string" ? msg.id : "msg",
      role: msg.role,
      content: trimmed,
      createdAt: typeof msg.createdAt === "string" ? msg.createdAt : new Date().toISOString(),
      error: Boolean(msg.error),
    });
  }

  if (
    sanitizedMessages.length === 0 ||
    sanitizedMessages[sanitizedMessages.length - 1].role !== "user"
  ) {
    res.status(400).json({ error: "The latest message must be from the user." });
    return;
  }

  const allowedTones: ResponseTone[] = ["balanced", "concise", "detailed", "tutor"];
  const allowedLangs: LanguageMode[] = ["auto", "english", "hindi", "hinglish"];
  const tone = allowedTones.includes(body.tone as ResponseTone)
    ? (body.tone as ResponseTone)
    : "balanced";
  const languageMode = allowedLangs.includes(body.languageMode as LanguageMode)
    ? (body.languageMode as LanguageMode)
    : "auto";

  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) {
      controller.abort();
    }
  });

  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    const fullText = await streamChatResponse(
      sanitizedMessages,
      { tone, languageMode, signal: controller.signal },
      {
        onDelta: (text) => {
          sendEvent({ type: "delta", text });
        },
      }
    );
    if (!controller.signal.aborted && !fullText.trim()) {
      sendEvent({
        type: "error",
        status: 502,
        error: "Gemini returned an empty response. Please try again.",
      });
    } else {
      sendEvent({ type: "done", text: fullText });
    }
    res.end();
  } catch (err) {
    const formatted = formatGeminiError(err);
    sendEvent({ type: "error", status: formatted.status, error: formatted.message });
    res.end();
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Production build not found.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`IntelliChat server listening on http://localhost:${PORT}`);
  });
}

startServer();
