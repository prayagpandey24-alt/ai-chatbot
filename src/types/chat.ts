export type MessageRole = "user" | "assistant";

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  error?: boolean;
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export type ResponseTone = "balanced" | "concise" | "detailed" | "tutor";
export type LanguageMode = "auto" | "english" | "hindi" | "hinglish";
export type ThemeMode = "dark" | "light";

export interface ChatPreferences {
  responseTone: ResponseTone;
  languageMode: LanguageMode;
  sendOnEnter: boolean;
  autoScroll: boolean;
}

export interface UserProfile {
  name: string;
  role: string;
  email: string;
}

export interface AppSettings {
  preferences: ChatPreferences;
  profile: UserProfile;
}

export interface HealthStatus {
  ok: boolean;
  geminiConfigured: boolean;
  model: string;
  storage: string;
  error?: string;
}

export const AI_MASCOT_IMAGE = "/src/assets/images/intellichat_ai_mascot_1797434013707.jpg";
export const USER_AVATAR_IMAGE = "/src/assets/images/intellichat_user_avatar_1797434014710.jpg";
