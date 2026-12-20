import { GoogleGenAI } from "@google/genai";
import type { ChatMessage, LanguageMode, ResponseTone } from "./types.ts";

export const GEMINI_MODEL = "gemini-3.5-flash-lite";
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-4-hydrogen"] as const;

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function isGeminiConfigured(): boolean {
  return Boolean(process.env.GEMINI_API_KEY?.trim());
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured on the server. Add it in Settings > Secrets to enable AI responses."
    );
  }
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function buildSystemInstruction(tone: ResponseTone, languageMode: LanguageMode): string {
  const toneGuide: Record<ResponseTone, string> = {
    balanced:
      "Provide clear, well-structured, comprehensive yet approachable answers with headings or bullet points when helpful.",
    concise:
      "Keep responses crisp, direct, and concise while preserving full technical accuracy.",
    detailed:
      "Provide thorough, in-depth explanations with step-by-step reasoning, edge cases, and practical examples.",
    tutor:
      "Explain concepts like an encouraging computer science mentor—break down difficult ideas into intuitive analogies, step-by-step walkthroughs, and check understanding.",
  };

  const languageGuide: Record<LanguageMode, string> = {
    auto: "Understand and respond naturally in English, Hindi (Devanagari script), or Hinglish (Hindi written in Roman script mixed with English) matching whatever language the user uses.",
    english: "Always respond in clear, natural English unless explicitly asked to translate.",
    hindi: "Respond in clear, natural Hindi (Devanagari script) while keeping technical programming keywords accurate.",
    hinglish:
      "Respond primarily in natural, friendly Hinglish (conversational Hindi in Roman script mixed with clear English technical terms) unless asked otherwise.",
  };

  return [
    "You are IntelliChat, a modern, intelligent AI assistant powered by Google Gemini.",
    "Capabilities: general knowledge, programming explanations, writing and debugging code, college assignments and study guidance, technology, everyday topics, drafting emails/applications/documents, and language translation.",
    "Always remember earlier messages in the conversation and answer follow-up questions accurately using context.",
    toneGuide[tone] ?? toneGuide.balanced,
    languageGuide[languageMode] ?? languageGuide.auto,
    "When sharing code, always use fenced Markdown code blocks with the appropriate language identifier (e.g. ```typescript, ```python, ```sql).",
    "Never invent fake sources or pretend to execute external tools you do not have.",
  ].join("\n");
}

function formatConversationInput(messages: ChatMessage[]) {
  const validMessages = messages.filter(
    (m) => !m.error && typeof m.content === "string" && m.content.trim().length > 0
  );
  if (validMessages.length === 1 && validMessages[0].role === "user") {
    return validMessages[0].content;
  }
  return validMessages.map((msg) =>
    msg.role === "assistant"
      ? {
          type: "model_output" as const,
          content: [{ type: "text" as const, text: msg.content }],
        }
      : {
          type: "user_input" as const,
          content: [{ type: "text" as const, text: msg.content }],
        }
  );
}

export interface StreamCallbacks {
  onDelta: (text: string) => void;
}

function isTransientOrRateError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("429") ||
    msg.includes("high demand") ||
    msg.includes("rate limit") ||
    msg.includes("resource_exhausted") ||
    msg.includes("unavailable") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout")
  );
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error("Aborted"));
      return;
    }
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new Error("Aborted"));
      },
      { once: true }
    );
  });
}

export async function streamChatResponse(
  messages: ChatMessage[],
  options: { tone?: ResponseTone; languageMode?: LanguageMode; signal?: AbortSignal },
  callbacks: StreamCallbacks
): Promise<string> {
  const ai = getGeminiClient();
  const tone = options.tone ?? "balanced";
  const languageMode = options.languageMode ?? "auto";
  const systemInstruction = buildSystemInstruction(tone, languageMode);
  const input = formatConversationInput(messages);

  let lastError: unknown;

  for (const model of FALLBACK_MODELS) {
    const maxAttempts = 2;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      if (options.signal?.aborted) {
        return "";
      }
      let fullText = "";
      try {
        const stream = await ai.interactions.create({
          model,
          input,
          system_instruction: systemInstruction,
          store: false,
          stream: true,
        });

        for await (const event of stream) {
          if (options.signal?.aborted) {
            break;
          }
          if (
            event.event_type === "step.delta" &&
            event.delta &&
            event.delta.type === "text" &&
            typeof event.delta.text === "string" &&
            event.delta.text.length > 0
          ) {
            fullText += event.delta.text;
            callbacks.onDelta(event.delta.text);
          }
        }
        return fullText;
      } catch (err) {
        lastError = err;
        if (fullText.length > 0 || options.signal?.aborted) {
          throw err;
        }
        if (!isTransientOrRateError(err)) {
          throw err;
        }
        if (attempt < maxAttempts) {
          await sleep(500 * attempt, options.signal);
        }
      }
    }
  }

  throw lastError;
}

export function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (lower.includes("gemini_api_key is not configured")) {
    return { status: 503, message: raw };
  }
  if (lower.includes("503") || lower.includes("high demand") || lower.includes("unavailable")) {
    return {
      status: 503,
      message:
        "Gemini is temporarily experiencing high demand. Please click Retry in a few seconds.",
    };
  }
  if (
    lower.includes("api_key_invalid") ||
    lower.includes("permission_denied") ||
    lower.includes("403") ||
    lower.includes("api key")
  ) {
    return {
      status: 403,
      message:
        "Gemini API authentication failed. Please verify your GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429") || lower.includes("quota")) {
    return {
      status: 429,
      message:
        "Gemini API rate limit or quota reached. Please wait a moment and try again.",
    };
  }
  if (lower.includes("not_found") || lower.includes("404")) {
    return {
      status: 404,
      message: `The configured Gemini model (${GEMINI_MODEL}) was not found.`,
    };
  }
  return {
    status: 500,
    message: raw || "An unexpected error occurred while generating a response.",
  };
}
