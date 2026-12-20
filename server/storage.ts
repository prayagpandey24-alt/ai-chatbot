import fs from "node:fs";
import path from "node:path";
import type {
  AppSettingsPayload,
  ChatMessage,
  ChatPreferences,
  Conversation,
  UserProfile,
} from "./types.ts";

interface DatabaseSchema {
  conversations: Conversation[];
  preferences: ChatPreferences;
  profile: UserProfile;
}

const DATA_DIR = path.resolve(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "intellichat.db.json");

const DEFAULT_PREFERENCES: ChatPreferences = {
  responseTone: "balanced",
  languageMode: "auto",
  sendOnEnter: true,
  autoScroll: true,
};

const DEFAULT_PROFILE: UserProfile = {
  name: "Alex Rivera",
  role: "Computer Science Student",
  email: "alex@intellichat.local",
};

function ensureDbFile(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial: DatabaseSchema = {
      conversations: [],
      preferences: DEFAULT_PREFERENCES,
      profile: DEFAULT_PROFILE,
    };
    writeDbAtomic(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences ?? {}) },
      profile: { ...DEFAULT_PROFILE, ...(parsed.profile ?? {}) },
    };
  } catch {
    return {
      conversations: [],
      preferences: DEFAULT_PREFERENCES,
      profile: DEFAULT_PROFILE,
    };
  }
}

function writeDbAtomic(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmpFile, DB_FILE);
}

export function listConversations(): Conversation[] {
  const db = ensureDbFile();
  return [...db.conversations].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function getConversation(id: string): Conversation | null {
  const db = ensureDbFile();
  return db.conversations.find((c) => c.id === id) ?? null;
}

export function upsertConversation(conv: Conversation): Conversation {
  const db = ensureDbFile();
  const idx = db.conversations.findIndex((c) => c.id === conv.id);
  const sanitized: Conversation = {
    id: conv.id,
    title: conv.title.slice(0, 120) || "New Chat",
    createdAt: conv.createdAt,
    updatedAt: conv.updatedAt,
    messages: conv.messages.slice(-200).map((m: ChatMessage) => ({
      id: m.id,
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? ""),
      createdAt: m.createdAt,
      ...(m.error ? { error: true } : {}),
    })),
  };
  if (idx >= 0) {
    db.conversations[idx] = sanitized;
  } else {
    db.conversations.unshift(sanitized);
  }
  writeDbAtomic(db);
  return sanitized;
}

export function updateConversationMeta(
  id: string,
  patch: { title?: string; messages?: ChatMessage[]; updatedAt?: string }
): Conversation | null {
  const db = ensureDbFile();
  const existing = db.conversations.find((c) => c.id === id);
  if (!existing) return null;
  const updated: Conversation = {
    ...existing,
    ...(typeof patch.title === "string"
      ? { title: patch.title.trim().slice(0, 120) || existing.title }
      : {}),
    ...(Array.isArray(patch.messages) ? { messages: patch.messages.slice(-200) } : {}),
    updatedAt: patch.updatedAt ?? new Date().toISOString(),
  };
  const idx = db.conversations.findIndex((c) => c.id === id);
  db.conversations[idx] = updated;
  writeDbAtomic(db);
  return updated;
}

export function deleteConversation(id: string): boolean {
  const db = ensureDbFile();
  const before = db.conversations.length;
  db.conversations = db.conversations.filter((c) => c.id !== id);
  if (db.conversations.length === before) return false;
  writeDbAtomic(db);
  return true;
}

export function clearAllConversations(): void {
  const db = ensureDbFile();
  db.conversations = [];
  writeDbAtomic(db);
}

export function getSettings(): AppSettingsPayload {
  const db = ensureDbFile();
  return {
    preferences: db.preferences,
    profile: db.profile,
  };
}

export function saveSettings(payload: Partial<AppSettingsPayload>): AppSettingsPayload {
  const db = ensureDbFile();
  if (payload.preferences) {
    db.preferences = {
      ...db.preferences,
      ...payload.preferences,
    };
  }
  if (payload.profile) {
    db.profile = {
      name: (payload.profile.name ?? db.profile.name).trim().slice(0, 80) || DEFAULT_PROFILE.name,
      role: (payload.profile.role ?? db.profile.role).trim().slice(0, 80) || DEFAULT_PROFILE.role,
      email: (payload.profile.email ?? db.profile.email).trim().slice(0, 120) || DEFAULT_PROFILE.email,
    };
  }
  writeDbAtomic(db);
  return {
    preferences: db.preferences,
    profile: db.profile,
  };
}
