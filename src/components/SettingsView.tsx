import React, { useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Database,
  Menu,
  Moon,
  RefreshCw,
  Save,
  Server,
  Sun,
  Trash2,
  WifiOff,
} from "lucide-react";
import type {
  AppSettings,
  HealthStatus,
  LanguageMode,
  ResponseTone,
  ThemeMode,
} from "../types/chat";

interface SettingsViewProps {
  theme: ThemeMode;
  settings: AppSettings;
  health: HealthStatus | null;
  conversationCount: number;
  storageSource: "database" | "localStorage";
  onOpenSidebar: () => void;
  onBackToChat: () => void;
  onSetTheme: (theme: ThemeMode) => void;
  onSaveSettings: (next: AppSettings) => Promise<void>;
  onRefreshHealth: () => Promise<void>;
  onRequestClearAll: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  theme,
  settings,
  health,
  conversationCount,
  storageSource,
  onOpenSidebar,
  onBackToChat,
  onSetTheme,
  onSaveSettings,
  onRefreshHealth,
  onRequestClearAll,
}) => {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [refreshingHealth, setRefreshingHealth] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    await onSaveSettings(draft);
    setSaving(false);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleHealthRefresh = async () => {
    setRefreshingHealth(true);
    await onRefreshHealth();
    setRefreshingHealth(false);
  };

  const tones: { value: ResponseTone; label: string; desc: string }[] = [
    { value: "balanced", label: "Balanced", desc: "Clear structure and helpful detail" },
    { value: "concise", label: "Concise", desc: "Direct, brief answers" },
    { value: "detailed", label: "Detailed", desc: "Deep walkthroughs and examples" },
    { value: "tutor", label: "Study Tutor", desc: "Patient step-by-step mentoring" },
  ];

  const languages: { value: LanguageMode; label: string }[] = [
    { value: "auto", label: "Auto-detect (English, Hindi & Hinglish)" },
    { value: "english", label: "English" },
    { value: "hindi", label: "Hindi" },
    { value: "hinglish", label: "Hinglish" },
  ];

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center justify-between gap-4 border-b border-slate-200/90 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-indigo-500/20 dark:bg-[#090f24]/80 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-indigo-500/20 dark:bg-[#0e1633] dark:text-slate-200 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white sm:text-lg">
            Settings & Preferences
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-indigo-500/20 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Chat</span>
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
        <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-6 pb-10">
          {/* Theme Selection */}
          <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-indigo-500/20 dark:bg-[#0f1736]/80">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Appearance & Theme
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Choose between IntelliChat&apos;s signature Dark Navy theme or crisp Light Mode.
            </p>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => onSetTheme("dark")}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                  theme === "dark"
                    ? "border-sky-400 bg-indigo-950/60 text-white shadow-md shadow-blue-500/15"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-indigo-500/20 dark:bg-white/5 dark:text-slate-300"
                }`}
              >
                <Moon className="h-5 w-5 text-sky-400" />
                <div>
                  <div className="text-sm font-semibold">Dark Navy</div>
                  <div className="text-xs opacity-75">Deep navy & glowing blue accents</div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSetTheme("light")}
                className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all ${
                  theme === "light"
                    ? "border-indigo-500 bg-indigo-50 text-indigo-950 shadow-md shadow-indigo-500/10"
                    : "border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 dark:border-indigo-500/20 dark:bg-white/5 dark:text-slate-300"
                }`}
              >
                <Sun className="h-5 w-5 text-amber-500" />
                <div>
                  <div className="text-sm font-semibold">Light Mode</div>
                  <div className="text-xs opacity-75">High-contrast daylight workspace</div>
                </div>
              </button>
            </div>
          </section>

          {/* Chat Preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-indigo-500/20 dark:bg-[#0f1736]/80 space-y-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                Chat Preferences
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Customize how IntelliChat formats answers and handles keyboard input.
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Assistant Tone
              </label>
              <div className="mt-2 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {tones.map((t) => {
                  const selected = draft.preferences.responseTone === t.value;
                  return (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          preferences: { ...prev.preferences, responseTone: t.value },
                        }))
                      }
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? "border-indigo-500 bg-indigo-50 text-indigo-950 dark:border-sky-400 dark:bg-indigo-600/25 dark:text-white"
                          : "border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300 dark:border-indigo-500/20 dark:bg-white/5 dark:text-slate-300"
                      }`}
                    >
                      <div className="text-sm font-semibold">{t.label}</div>
                      <div className="text-xs opacity-75">{t.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="language-mode-select"
                className="block text-sm font-medium text-slate-700 dark:text-slate-200"
              >
                Conversation Language Mode
              </label>
              <select
                id="language-mode-select"
                value={draft.preferences.languageMode}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    preferences: {
                      ...prev.preferences,
                      languageMode: e.target.value as LanguageMode,
                    },
                  }))
                }
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-500/25 dark:bg-[#090f24] dark:text-slate-100"
              >
                {languages.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-indigo-500/20 dark:bg-white/5">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Send on Enter
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Shift + Enter adds a new line
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.preferences.sendOnEnter}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, sendOnEnter: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-indigo-500/20 dark:bg-white/5">
                <div>
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Auto-scroll
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Follow streaming AI replies
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={draft.preferences.autoScroll}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      preferences: { ...prev.preferences, autoScroll: e.target.checked },
                    }))
                  }
                  className="h-4 w-4 accent-indigo-600"
                />
              </label>
            </div>
          </section>

          {/* User Profile */}
          <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-indigo-500/20 dark:bg-[#0f1736]/80 space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                User Profile
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Personalize your profile shown in the sidebar and chat bubbles.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={draft.profile.name}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, name: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-500/25 dark:bg-[#090f24] dark:text-white"
                />
              </div>
              <div>
                <label
                  htmlFor="profile-role"
                  className="block text-xs font-medium text-slate-600 dark:text-slate-300"
                >
                  Role or Track
                </label>
                <input
                  id="profile-role"
                  type="text"
                  value={draft.profile.role}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, role: e.target.value },
                    }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-indigo-500/25 dark:bg-[#090f24] dark:text-white"
                />
              </div>
            </div>

            <div className="flex items-center justify-end pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/25 transition-all hover:from-violet-500 hover:to-blue-500 disabled:opacity-60 whitespace-nowrap"
              >
                {savedNotice ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Preferences Saved</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{saving ? "Saving..." : "Save Preferences"}</span>
                  </>
                )}
              </button>
            </div>
          </section>

          {/* API Connection Status */}
          <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-indigo-500/20 dark:bg-[#0f1736]/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  API Connection Status
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Server-side Google Gemini integration and persistent database status.
                </p>
              </div>
              <button
                type="button"
                onClick={handleHealthRefresh}
                disabled={refreshingHealth}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-indigo-500/25 dark:bg-white/5 dark:text-slate-200 dark:hover:bg-white/10 whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${refreshingHealth ? "animate-spin" : ""}`}
                />
                <span>Check Connection</span>
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-indigo-500/20 dark:bg-[#090f24]/80">
                <div className="text-xs text-slate-500 dark:text-slate-400">Gemini API</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold">
                  {health?.ok && health?.geminiConfigured ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Connected
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                      <WifiOff className="h-4 w-4" />
                      {health?.ok ? "Key Not Set" : "Offline"}
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-indigo-500/20 dark:bg-[#090f24]/80">
                <div className="text-xs text-slate-500 dark:text-slate-400">Active Model</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                  <Server className="h-4 w-4 text-indigo-500 dark:text-sky-400" />
                  <span>Gemini 3.5 Flash Lite</span>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-indigo-500/20 dark:bg-[#090f24]/80">
                <div className="text-xs text-slate-500 dark:text-slate-400">Storage Mode</div>
                <div className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                  <Database className="h-4 w-4 text-violet-500 dark:text-sky-400" />
                  <span>
                    {storageSource === "database"
                      ? "Server DB + Local Backup"
                      : "Local Storage Fallback"}
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Clear Chat History */}
          <section className="rounded-2xl border border-rose-200/80 bg-rose-50/50 p-5 dark:border-rose-500/25 dark:bg-rose-950/20">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                  Clear Chat History
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                  Permanently remove all{" "}
                  <span className="font-mono font-semibold tabular-nums">
                    {conversationCount}
                  </span>{" "}
                  saved conversations from both server storage and browser cache.
                </p>
              </div>
              <button
                type="button"
                onClick={onRequestClearAll}
                disabled={conversationCount === 0}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
              >
                <Trash2 className="h-4 w-4" />
                <span>Clear All History</span>
              </button>
            </div>
          </section>

          {/* Application Information */}
          <section className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm dark:border-indigo-500/20 dark:bg-[#0f1736]/80">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Application Information
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-3 text-sm text-slate-600 dark:text-slate-300 sm:grid-cols-2">
              <div>
                <span className="font-medium text-slate-900 dark:text-white">Application:</span>{" "}
                IntelliChat – AI Chatbot Assistant
              </div>
              <div>
                <span className="font-medium text-slate-900 dark:text-white">Tagline:</span>{" "}
                Ask. Learn. Explore.
              </div>
              <div>
                <span className="font-medium text-slate-900 dark:text-white">Stack:</span>{" "}
                React 19 · TypeScript · Tailwind CSS · Express · Node.js
              </div>
              <div>
                <span className="font-medium text-slate-900 dark:text-white">API Security:</span>{" "}
                Server-side proxy (<code className="font-mono text-xs">/api/chat</code>)
              </div>
            </div>
          </section>
        </form>
      </div>
    </div>
  );
};
