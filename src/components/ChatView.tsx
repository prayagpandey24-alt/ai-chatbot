import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  Check,
  Copy,
  Eraser,
  Menu,
  Pencil,
  Plus,
  RefreshCw,
  Send,
  Square,
  User,
} from "lucide-react";
import {
  AI_MASCOT_IMAGE,
  USER_AVATAR_IMAGE,
  type ChatMessage,
  type ChatPreferences,
  type Conversation,
  type HealthStatus,
  type UserProfile,
} from "../types/chat";
import { DashboardWelcome } from "./DashboardWelcome";
import { MarkdownRenderer } from "./MarkdownRenderer";

interface ChatViewProps {
  conversation: Conversation | null;
  isStreaming: boolean;
  preferences: ChatPreferences;
  profile: UserProfile;
  health: HealthStatus | null;
  onOpenSidebar: () => void;
  onNewChat: () => void;
  onSendMessage: (content: string, customTitle?: string) => void;
  onStopStreaming: () => void;
  onRegenerate: (assistantMessageId: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onRequestClearConversation: () => void;
}

export const ChatView: React.FC<ChatViewProps> = ({
  conversation,
  isStreaming,
  preferences,
  profile,
  health,
  onOpenSidebar,
  onNewChat,
  onSendMessage,
  onStopStreaming,
  onRegenerate,
  onRenameConversation,
  onRequestClearConversation,
}) => {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [aiImgErr, setAiImgErr] = useState(false);
  const [userImgErr, setUserImgErr] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const messages = conversation?.messages ?? [];

  useEffect(() => {
    if (preferences.autoScroll && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, messages[messages.length - 1]?.content, preferences.autoScroll]);

  useEffect(() => {
    setIsRenaming(false);
  }, [conversation?.id]);

  const adjustTextareaHeight = () => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    onSendMessage(trimmed);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (preferences.sendOnEnter) {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleCopyMessage = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const commitRename = () => {
    if (conversation && renameValue.trim()) {
      onRenameConversation(conversation.id, renameValue.trim());
    }
    setIsRenaming(false);
  };

  const formatTime = (iso: string) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } catch {
      return "";
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Top Workspace Bar */}
      <header className="flex items-center justify-between gap-4 border-b border-slate-200/90 bg-white/80 px-4 py-3 backdrop-blur-md dark:border-indigo-500/20 dark:bg-[#090f24]/80 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-indigo-500/20 dark:bg-[#0e1633] dark:text-slate-200 dark:hover:bg-white/10 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          {conversation ? (
            <div className="flex min-w-0 items-center gap-2">
              {isRenaming ? (
                <input
                  type="text"
                  value={renameValue}
                  autoFocus
                  onChange={(e) => setRenameValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") commitRename();
                    if (e.key === "Escape") setIsRenaming(false);
                  }}
                  onBlur={commitRename}
                  className="w-56 rounded-lg border border-indigo-400 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 focus:outline-none dark:bg-[#0e1633] dark:text-white"
                  aria-label="Edit conversation title"
                />
              ) : (
                <>
                  <h2 className="font-display truncate text-sm font-semibold text-slate-900 dark:text-white sm:text-base">
                    {conversation.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setRenameValue(conversation.title);
                      setIsRenaming(true);
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                    aria-label="Rename conversation"
                    title="Rename conversation"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
              <span className="hidden text-xs text-slate-400 dark:text-slate-500 sm:inline">
                ·
              </span>
              <span className="hidden font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400 sm:inline whitespace-nowrap shrink-0">
                {messages.length} {messages.length === 1 ? "message" : "messages"}
              </span>
            </div>
          ) : (
            <div className="font-display text-sm font-semibold text-slate-900 dark:text-white sm:text-base whitespace-nowrap shrink-0">
              IntelliChat Assistant
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {conversation && messages.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearConversation}
              disabled={isStreaming}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-indigo-500/20 dark:bg-white/5 dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/15 dark:hover:text-rose-300 whitespace-nowrap shrink-0"
            >
              <Eraser className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear chat</span>
            </button>
          )}
          <button
            type="button"
            onClick={onNewChat}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-violet-500 hover:to-blue-500 focus-visible:outline-2 focus-visible:outline-indigo-500 lg:hidden whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </button>
        </div>
      </header>

      {/* Scrollable Chat Body or Dashboard Welcome */}
      <div className="flex-1 overflow-y-auto">
        {messages.length === 0 ? (
          <DashboardWelcome
            health={health}
            onQuickPrompt={(title, prompt) => onSendMessage(prompt, title)}
          />
        ) : (
          <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-6">
            {messages.map((msg, index) => {
              const isUser = msg.role === "user";
              const isLastMessage = index === messages.length - 1;
              const showTypingDots = !isUser && isStreaming && isLastMessage && !msg.content;

              if (isUser) {
                return (
                  <div key={msg.id} className="flex items-start justify-end gap-3">
                    <div className="flex max-w-[85%] flex-col items-end sm:max-w-[75%]">
                      <div className="rounded-2xl rounded-tr-sm bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-600 px-4 py-3 text-[15px] leading-relaxed text-white shadow-md shadow-indigo-600/20">
                        <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                      </div>
                      <span className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                        {profile.name} · {formatTime(msg.createdAt)}
                      </span>
                    </div>
                    {!userImgErr ? (
                      <img
                        src={USER_AVATAR_IMAGE}
                        alt={profile.name}
                        referrerPolicy="no-referrer"
                        onError={() => setUserImgErr(true)}
                        className="h-9 w-9 shrink-0 rounded-full border border-indigo-400/40 object-cover shadow-sm"
                      />
                    ) : (
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-blue-600 text-white">
                        <User className="h-4 w-4" />
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div key={msg.id} className="flex items-start gap-3">
                  {!aiImgErr ? (
                    <img
                      src={AI_MASCOT_IMAGE}
                      alt="IntelliChat AI"
                      referrerPolicy="no-referrer"
                      onError={() => setAiImgErr(true)}
                      className="h-9 w-9 shrink-0 rounded-full border border-indigo-400/35 object-cover shadow-sm"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#11193a] text-sky-400 border border-indigo-500/30">
                      <Bot className="h-4 w-4" />
                    </div>
                  )}

                  <div className="min-w-0 flex-1 max-w-[88%] sm:max-w-[82%]">
                    <div
                      className={`rounded-2xl rounded-tl-sm border px-4 py-3.5 backdrop-blur-md ${
                        msg.error
                          ? "border-rose-300 bg-rose-50/90 text-rose-900 dark:border-rose-500/40 dark:bg-rose-950/35 dark:text-rose-200"
                          : "border-slate-200/90 bg-white/90 shadow-sm dark:border-indigo-500/20 dark:bg-[#0f1736]/80"
                      }`}
                    >
                      {showTypingDots ? (
                        <div
                          className="flex items-center gap-1.5 py-1.5"
                          aria-label="IntelliChat is typing"
                        >
                          <span className="typing-dot h-2 w-2 rounded-full bg-indigo-500 dark:bg-sky-400" />
                          <span className="typing-dot h-2 w-2 rounded-full bg-indigo-500 dark:bg-sky-400" />
                          <span className="typing-dot h-2 w-2 rounded-full bg-indigo-500 dark:bg-sky-400" />
                        </div>
                      ) : msg.error ? (
                        <div className="flex items-start gap-2.5 text-sm">
                          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                          <p className="leading-relaxed">{msg.content}</p>
                        </div>
                      ) : (
                        <MarkdownRenderer content={msg.content} />
                      )}
                    </div>

                    {/* Message Actions */}
                    {!showTypingDots && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 px-1">
                        <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                          IntelliChat · {formatTime(msg.createdAt)}
                        </span>

                        {!msg.error && msg.content && (
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}

                        {!isStreaming && (
                          <button
                            type="button"
                            onClick={() => onRegenerate(msg.id)}
                            className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>{msg.error ? "Retry" : "Regenerate"}</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Bottom Message Composer */}
      <div className="border-t border-slate-200/90 bg-white/85 px-4 py-3.5 backdrop-blur-md dark:border-indigo-500/20 dark:bg-[#090f24]/85 sm:px-6">
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-4xl">
          <div className="flex items-end gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/90 p-2 shadow-sm transition-colors focus-within:border-indigo-500 focus-within:bg-white dark:border-indigo-500/25 dark:bg-[#0e1633] dark:focus-within:border-sky-400/60 dark:focus-within:bg-[#111a3c]">
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                adjustTextareaHeight();
              }}
              onKeyDown={handleKeyDown}
              placeholder="Ask IntelliChat anything in English, Hindi, or Hinglish..."
              aria-label="Message input"
              className="max-h-[180px] min-h-[42px] flex-1 resize-none bg-transparent px-2.5 py-2 text-[15px] text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100 dark:placeholder:text-slate-500"
            />
            {isStreaming ? (
              <button
                type="button"
                onClick={onStopStreaming}
                className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-rose-500 focus-visible:outline-2 focus-visible:outline-rose-500 whitespace-nowrap"
                aria-label="Stop generating"
              >
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-md shadow-indigo-600/25 transition-all hover:from-violet-500 hover:to-blue-500 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-indigo-500"
                aria-label="Send message"
              >
                <Send className="h-4 w-4" />
              </button>
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400 dark:text-slate-500">
            {preferences.sendOnEnter
              ? "Press Enter to send · Shift + Enter for a new line · Supports English, Hindi & Hinglish"
              : "Press Ctrl/Cmd + Enter to send · Enter for a new line · Supports English, Hindi & Hinglish"}
          </p>
        </form>
      </div>
    </div>
  );
};
