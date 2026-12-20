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

export interface AppSettingsPayload {
  preferences: ChatPreferences;
  profile: UserProfile;
}
