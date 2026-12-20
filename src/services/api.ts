import type {
  AppSettings,
  ChatMessage,
  Conversation,
  HealthStatus,
  LanguageMode,
  ResponseTone,
} from "../types/chat";

const LS_CONVERSATIONS_KEY = "intellichat_conversations_v1";
const LS_SETTINGS_KEY = "intellichat_settings_v1";

export const DEFAULT_SETTINGS: AppSettings = {
  preferences: {
    responseTone: "balanced",
    languageMode: "auto",
    sendOnEnter: true,
    autoScroll: true,
  },
  profile: {
    name: "Alex Rivera",
    role: "Computer Science Student",
    email: "alex@intellichat.local",
  },
};

function readLocalConversations(): Conversation[] {
  try {
    const raw = localStorage.getItem(LS_CONVERSATIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalConversations(conversations: Conversation[]): void {
  try {
    localStorage.setItem(LS_CONVERSATIONS_KEY, JSON.stringify(conversations));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function readLocalSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(LS_SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      preferences: { ...DEFAULT_SETTINGS.preferences, ...(parsed.preferences ?? {}) },
      profile: { ...DEFAULT_SETTINGS.profile, ...(parsed.profile ?? {}) },
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function writeLocalSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(LS_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function fetchHealthStatus(): Promise<HealthStatus> {
  try {
    const res = await fetch("/api/health");
    if (!res.ok) {
      return {
        ok: false,
        geminiConfigured: false,
        model: "gemini-3.5-flash-lite",
        storage: "local-storage",
        error: `Health check returned HTTP ${res.status}`,
      };
    }
    return (await res.json()) as HealthStatus;
  } catch (err) {
    return {
      ok: false,
      geminiConfigured: false,
      model: "gemini-3.5-flash-lite",
      storage: "local-storage",
      error: err instanceof Error ? err.message : "Backend unreachable",
    };
  }
}

export async function loadConversations(): Promise<{
  conversations: Conversation[];
  source: "database" | "localStorage";
}> {
  const local = readLocalConversations();
  try {
    const res = await fetch("/api/conversations");
    if (!res.ok) throw new Error("Failed to fetch conversations");
    const data = (await res.json()) as { conversations: Conversation[] };
    const remote = Array.isArray(data.conversations) ? data.conversations : [];
    if (remote.length > 0) {
      writeLocalConversations(remote);
      return { conversations: remote, source: "database" };
    }
    // If database is empty but localStorage has conversations (e.g. after server restart), sync them up
    if (local.length > 0) {
      await Promise.allSettled(local.map((conv) => saveConversation(conv)));
      return { conversations: local, source: "localStorage" };
    }
    return { conversations: [], source: "database" };
  } catch {
    return { conversations: local, source: "localStorage" };
  }
}

export async function saveConversation(conversation: Conversation): Promise<Conversation> {
  const existingLocal = readLocalConversations();
  const idx = existingLocal.findIndex((c) => c.id === conversation.id);
  const nextLocal =
    idx >= 0
      ? existingLocal.map((c) => (c.id === conversation.id ? conversation : c))
      : [conversation, ...existingLocal];
  writeLocalConversations(nextLocal);

  try {
    const res = await fetch("/api/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(conversation),
    });
    if (res.ok) {
      const data = (await res.json()) as { conversation: Conversation };
      return data.conversation;
    }
  } catch {
    // Fallback already persisted in localStorage
  }
  return conversation;
}

export async function renameConversationApi(id: string, title: string): Promise<void> {
  const local = readLocalConversations().map((c) =>
    c.id === id ? { ...c, title, updatedAt: new Date().toISOString() } : c
  );
  writeLocalConversations(local);

  try {
    await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title }),
    });
  } catch {
    // Fallback already updated in localStorage
  }
}

export async function deleteConversationApi(id: string): Promise<void> {
  const local = readLocalConversations().filter((c) => c.id !== id);
  writeLocalConversations(local);

  try {
    await fetch(`/api/conversations/${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
  } catch {
    // Fallback already deleted in localStorage
  }
}

export async function clearAllConversationsApi(): Promise<void> {
  writeLocalConversations([]);
  try {
    await fetch("/api/conversations", { method: "DELETE" });
  } catch {
    // Fallback already cleared in localStorage
  }
}

export async function loadSettings(): Promise<AppSettings> {
  const local = readLocalSettings();
  try {
    const res = await fetch("/api/preferences");
    if (!res.ok) return local;
    const data = (await res.json()) as AppSettings;
    const merged: AppSettings = {
      preferences: { ...DEFAULT_SETTINGS.preferences, ...(data.preferences ?? {}) },
      profile: { ...DEFAULT_SETTINGS.profile, ...(data.profile ?? {}) },
    };
    writeLocalSettings(merged);
    return merged;
  } catch {
    return local;
  }
}

export async function saveSettingsApi(settings: AppSettings): Promise<AppSettings> {
  writeLocalSettings(settings);
  try {
    const res = await fetch("/api/preferences", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      return (await res.json()) as AppSettings;
    }
  } catch {
    // Local fallback saved
  }
  return settings;
}

export async function streamChatMessage(params: {
  messages: ChatMessage[];
  tone: ResponseTone;
  languageMode: LanguageMode;
  signal?: AbortSignal;
  onDelta: (chunk: string) => void;
}): Promise<string> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: params.messages,
      tone: params.tone,
      languageMode: params.languageMode,
    }),
    signal: params.signal,
  });

  if (!response.ok) {
    let errMsg = `Request failed with status ${response.status}`;
    try {
      const data = (await response.json()) as { error?: string };
      if (data.error) errMsg = data.error;
    } catch {
      // Ignore parse error
    }
    throw new Error(errMsg);
  }

  if (!response.body) {
    throw new Error("Streaming response body is unavailable.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let accumulated = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const parts = buffer.split("\n\n");
    buffer = parts.pop() ?? "";

    for (const part of parts) {
      const lines = part.split("\n");
      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const jsonStr = line.slice(6).trim();
        if (!jsonStr) continue;
        let evt: { type?: string; text?: string; error?: string };
        try {
          evt = JSON.parse(jsonStr);
        } catch {
          continue;
        }
        if (evt.type === "delta" && typeof evt.text === "string") {
          accumulated += evt.text;
          params.onDelta(evt.text);
        } else if (evt.type === "error") {
          throw new Error(evt.error || "Gemini failed to generate a response.");
        }
      }
    }
  }

  return accumulated;
}
