import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AboutModal } from "./components/AboutModal";
import { ChatView } from "./components/ChatView";
import { ConfirmModal } from "./components/ConfirmModal";
import { SettingsView } from "./components/SettingsView";
import { Sidebar } from "./components/Sidebar";
import {
  clearAllConversationsApi,
  DEFAULT_SETTINGS,
  deleteConversationApi,
  fetchHealthStatus,
  loadConversations,
  loadSettings,
  renameConversationApi,
  saveConversation,
  saveSettingsApi,
  streamChatMessage,
} from "./services/api";
import type {
  AppSettings,
  ChatMessage,
  Conversation,
  HealthStatus,
  ThemeMode,
} from "./types/chat";

function createId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function deriveTitle(prompt: string, customTitle?: string): string {
  if (customTitle?.trim()) return customTitle.trim();
  const clean = prompt.replace(/\s+/g, " ").trim();
  if (clean.length <= 44) return clean || "New Chat";
  return `${clean.slice(0, 44).trimEnd()}...`;
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem("intellichat_theme") === "light" ? "light" : "dark";
    } catch {
      return "dark";
    }
  });

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<"chat" | "settings">("chat");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [storageSource, setStorageSource] = useState<"database" | "localStorage">("database");
  const [isStreaming, setIsStreaming] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    mode: "clear-all" | "clear-current" | null;
  }>({ mode: null });

  const abortRef = useRef<AbortController | null>(null);
  const conversationsRef = useRef<Conversation[]>([]);

  useEffect(() => {
    conversationsRef.current = conversations;
  }, [conversations]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    try {
      localStorage.setItem("intellichat_theme", theme);
    } catch {
      // Ignore storage failures
    }
  }, [theme]);

  const refreshHealth = useCallback(async () => {
    const status = await fetchHealthStatus();
    setHealth(status);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const [convResult, loadedSettings, healthStatus] = await Promise.all([
        loadConversations(),
        loadSettings(),
        fetchHealthStatus(),
      ]);
      if (!mounted) return;
      setConversations(convResult.conversations);
      setStorageSource(convResult.source);
      setSettings(loadedSettings);
      setHealth(healthStatus);
      try {
        const lastActive = localStorage.getItem("intellichat_active_id");
        if (lastActive && convResult.conversations.some((c) => c.id === lastActive)) {
          setActiveId(lastActive);
        }
      } catch {
        // Ignore storage errors
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (activeId) {
        localStorage.setItem("intellichat_active_id", activeId);
      } else {
        localStorage.removeItem("intellichat_active_id");
      }
    } catch {
      // Ignore storage errors
    }
  }, [activeId]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? null,
    [conversations, activeId]
  );

  const updateConversationInState = useCallback((updated: Conversation) => {
    setConversations((prev) => {
      const exists = prev.some((c) => c.id === updated.id);
      const next = exists
        ? prev.map((c) => (c.id === updated.id ? updated : c))
        : [updated, ...prev];
      return [...next].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
    });
  }, []);

  const runAssistantStream = useCallback(
    async (conv: Conversation, assistantMsgId: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setIsStreaming(true);

      const historyForApi = conv.messages.filter((m) => m.id !== assistantMsgId);
      let accumulatedText = "";

      try {
        await streamChatMessage({
          messages: historyForApi,
          tone: settings.preferences.responseTone,
          languageMode: settings.preferences.languageMode,
          signal: controller.signal,
          onDelta: (chunk) => {
            accumulatedText += chunk;
            setConversations((prev) =>
              prev.map((c) =>
                c.id === conv.id
                  ? {
                      ...c,
                      messages: c.messages.map((m) =>
                        m.id === assistantMsgId ? { ...m, content: accumulatedText, error: false } : m
                      ),
                    }
                  : c
              )
            );
          },
        });

        const finalMessages = (
          conversationsRef.current.find((c) => c.id === conv.id)?.messages ?? conv.messages
        ).map((m) =>
          m.id === assistantMsgId
            ? {
                ...m,
                content:
                  accumulatedText.trim() ||
                  "I did not receive a text response. Please try again.",
                error: !accumulatedText.trim(),
              }
            : m
        );

        const finalized: Conversation = {
          ...conv,
          updatedAt: new Date().toISOString(),
          messages: finalMessages,
        };
        updateConversationInState(finalized);
        await saveConversation(finalized);
      } catch (err) {
        if (controller.signal.aborted) {
          const stoppedMessages = (
            conversationsRef.current.find((c) => c.id === conv.id)?.messages ?? conv.messages
          ).map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  content: accumulatedText || "Response generation stopped.",
                  error: !accumulatedText,
                }
              : m
          );
          const stoppedConv: Conversation = {
            ...conv,
            updatedAt: new Date().toISOString(),
            messages: stoppedMessages,
          };
          updateConversationInState(stoppedConv);
          await saveConversation(stoppedConv);
        } else {
          const message =
            err instanceof Error
              ? err.message
              : "Failed to communicate with IntelliChat server.";
          const errorMessages = (
            conversationsRef.current.find((c) => c.id === conv.id)?.messages ?? conv.messages
          ).map((m) =>
            m.id === assistantMsgId ? { ...m, content: message, error: true } : m
          );
          const erroredConv: Conversation = {
            ...conv,
            updatedAt: new Date().toISOString(),
            messages: errorMessages,
          };
          updateConversationInState(erroredConv);
          await saveConversation(erroredConv);
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [settings.preferences.languageMode, settings.preferences.responseTone, updateConversationInState]
  );

  const handleSendMessage = useCallback(
    async (content: string, customTitle?: string) => {
      if (isStreaming) return;
      const now = new Date().toISOString();
      const userMsg: ChatMessage = {
        id: createId("msg"),
        role: "user",
        content,
        createdAt: now,
      };
      const assistantMsg: ChatMessage = {
        id: createId("msg"),
        role: "assistant",
        content: "",
        createdAt: now,
      };

      const targetConv: Conversation = activeConversation
        ? {
            ...activeConversation,
            updatedAt: now,
            messages: [...activeConversation.messages, userMsg, assistantMsg],
          }
        : {
            id: createId("chat"),
            title: deriveTitle(content, customTitle),
            createdAt: now,
            updatedAt: now,
            messages: [userMsg, assistantMsg],
          };

      setActiveView("chat");
      setActiveId(targetConv.id);
      updateConversationInState(targetConv);
      await saveConversation(targetConv);
      await runAssistantStream(targetConv, assistantMsg.id);
    },
    [activeConversation, isStreaming, runAssistantStream, updateConversationInState]
  );

  const handleRegenerate = useCallback(
    async (assistantMessageId: string) => {
      if (!activeConversation || isStreaming) return;
      const idx = activeConversation.messages.findIndex((m) => m.id === assistantMessageId);
      if (idx <= 0) return;

      const now = new Date().toISOString();
      const newAssistantMsg: ChatMessage = {
        id: createId("msg"),
        role: "assistant",
        content: "",
        createdAt: now,
      };

      const truncatedHistory = [
        ...activeConversation.messages.slice(0, idx),
        newAssistantMsg,
      ];
      const updatedConv: Conversation = {
        ...activeConversation,
        updatedAt: now,
        messages: truncatedHistory,
      };

      updateConversationInState(updatedConv);
      await saveConversation(updatedConv);
      await runAssistantStream(updatedConv, newAssistantMsg.id);
    },
    [activeConversation, isStreaming, runAssistantStream, updateConversationInState]
  );

  const handleStopStreaming = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleNewChat = useCallback(() => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    setActiveId(null);
    setActiveView("chat");
  }, [isStreaming]);

  const handleSelectConversation = useCallback(
    (id: string) => {
      if (isStreaming && id !== activeId) {
        abortRef.current?.abort();
      }
      setActiveId(id);
      setActiveView("chat");
    },
    [activeId, isStreaming]
  );

  const handleRenameConversation = useCallback(async (id: string, title: string) => {
    const cleanTitle = title.trim().slice(0, 120);
    if (!cleanTitle) return;
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title: cleanTitle } : c))
    );
    await renameConversationApi(id, cleanTitle);
  }, []);

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      if (id === activeId && isStreaming) {
        abortRef.current?.abort();
      }
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        setActiveId(null);
      }
      await deleteConversationApi(id);
    },
    [activeId, isStreaming]
  );

  const handleConfirmAction = useCallback(async () => {
    if (confirmState.mode === "clear-all") {
      if (isStreaming) abortRef.current?.abort();
      setConversations([]);
      setActiveId(null);
      setConfirmState({ mode: null });
      await clearAllConversationsApi();
    } else if (confirmState.mode === "clear-current" && activeConversation) {
      if (isStreaming) abortRef.current?.abort();
      const cleared: Conversation = {
        ...activeConversation,
        updatedAt: new Date().toISOString(),
        messages: [],
      };
      updateConversationInState(cleared);
      setConfirmState({ mode: null });
      await saveConversation(cleared);
    }
  }, [activeConversation, confirmState.mode, isStreaming, updateConversationInState]);

  const handleSaveSettings = useCallback(async (next: AppSettings) => {
    const saved = await saveSettingsApi(next);
    setSettings(saved);
  }, []);

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-slate-50 text-slate-900 dark:bg-[#060918] dark:text-slate-100">
      {/* Subtle Ambient Navy & Purple/Blue Atmospheric Gradients */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="absolute -top-40 -left-40 h-[520px] w-[520px] rounded-full bg-violet-500/10 blur-[120px] dark:bg-violet-700/20" />
        <div className="absolute top-1/3 -right-40 h-[520px] w-[520px] rounded-full bg-blue-500/10 blur-[120px] dark:bg-blue-600/20" />
      </div>

      {/* Left Sidebar */}
      <div className="relative z-20 flex h-full">
        <Sidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          conversations={conversations}
          activeId={activeId}
          activeView={activeView}
          theme={theme}
          profile={settings.profile}
          onNewChat={handleNewChat}
          onSelectConversation={handleSelectConversation}
          onRenameConversation={handleRenameConversation}
          onDeleteConversation={handleDeleteConversation}
          onRequestClearAll={() => setConfirmState({ mode: "clear-all" })}
          onToggleTheme={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
          onOpenSettings={() => setActiveView("settings")}
          onOpenAbout={() => setAboutOpen(true)}
        />
      </div>

      {/* Main Workspace */}
      <main className="relative z-10 flex min-w-0 flex-1 flex-col h-full">
        {activeView === "settings" ? (
          <SettingsView
            theme={theme}
            settings={settings}
            health={health}
            conversationCount={conversations.length}
            storageSource={storageSource}
            onOpenSidebar={() => setSidebarOpen(true)}
            onBackToChat={() => setActiveView("chat")}
            onSetTheme={setTheme}
            onSaveSettings={handleSaveSettings}
            onRefreshHealth={refreshHealth}
            onRequestClearAll={() => setConfirmState({ mode: "clear-all" })}
          />
        ) : (
          <ChatView
            conversation={activeConversation}
            isStreaming={isStreaming}
            preferences={settings.preferences}
            profile={settings.profile}
            health={health}
            onOpenSidebar={() => setSidebarOpen(true)}
            onNewChat={handleNewChat}
            onSendMessage={handleSendMessage}
            onStopStreaming={handleStopStreaming}
            onRegenerate={handleRegenerate}
            onRenameConversation={handleRenameConversation}
            onRequestClearConversation={() => setConfirmState({ mode: "clear-current" })}
          />
        )}
      </main>

      {/* Modals */}
      <AboutModal open={aboutOpen} onClose={() => setAboutOpen(false)} />

      <ConfirmModal
        open={confirmState.mode !== null}
        title={
          confirmState.mode === "clear-all"
            ? "Clear all conversations?"
            : "Clear current conversation?"
        }
        description={
          confirmState.mode === "clear-all"
            ? "This will permanently delete every saved conversation from IntelliChat history. This action cannot be undone."
            : "This will remove all messages inside the current conversation while keeping it in your sidebar."
        }
        confirmLabel={confirmState.mode === "clear-all" ? "Delete All" : "Clear Messages"}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState({ mode: null })}
      />
    </div>
  );
}
