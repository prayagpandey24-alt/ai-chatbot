import React, { useMemo, useState } from "react";
import {
  Check,
  Info,
  MessageSquare,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings,
  Sun,
  Trash2,
  User,
  X,
} from "lucide-react";
import {
  USER_AVATAR_IMAGE,
  type Conversation,
  type ThemeMode,
  type UserProfile,
} from "../types/chat";

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  conversations: Conversation[];
  activeId: string | null;
  activeView: "chat" | "settings";
  theme: ThemeMode;
  profile: UserProfile;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  onRequestClearAll: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  open,
  onClose,
  conversations,
  activeId,
  activeView,
  theme,
  profile,
  onNewChat,
  onSelectConversation,
  onRenameConversation,
  onDeleteConversation,
  onRequestClearAll,
  onToggleTheme,
  onOpenSettings,
  onOpenAbout,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [avatarFailed, setAvatarFailed] = useState(false);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (conv) =>
        conv.title.toLowerCase().includes(q) ||
        conv.messages.some((m) => m.content.toLowerCase().includes(q))
    );
  }, [conversations, searchQuery]);

  const startEditing = (conv: Conversation, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(conv.id);
    setEditingTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = editingTitle.trim();
    if (trimmed) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
    setEditingTitle("");
  };

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[280px] flex-col border-r border-slate-200/90 bg-white/95 backdrop-blur-xl transition-transform duration-200 ease-out dark:border-indigo-500/20 dark:bg-[#090f24]/95 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
        aria-label="Sidebar Navigation"
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 pt-5 pb-4">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-indigo-500 rounded-xl"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-500 shadow-md shadow-indigo-500/25">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-white"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3l1.9 4.5L18.5 9l-4.6 1.5L12 15l-1.9-4.5L5.5 9l4.6-1.5L12 3z" />
                <path d="M5 17h14" />
                <path d="M8 20h8" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white truncate">
                IntelliChat
              </div>
              <div className="text-[11px] font-medium text-slate-500 dark:text-sky-300/80 truncate">
                Ask. Learn. Explore.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10 lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* New Chat CTA */}
        <div className="px-4 pb-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-violet-500 hover:to-blue-500 hover:shadow-blue-500/30 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>New Chat</span>
          </button>
        </div>

        {/* Search Conversations */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              aria-label="Search conversations"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-indigo-500/20 dark:bg-[#0e1633] dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-400/60"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Chat History Header */}
        <div className="flex items-center justify-between px-4 pb-2">
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Chat History
          </span>
          <span className="font-mono text-xs tabular-nums text-slate-400 dark:text-slate-500">
            {conversations.length}
          </span>
        </div>

        {/* Chat History List */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-1">
          {filteredConversations.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center dark:border-indigo-500/20">
              <MessageSquare className="mx-auto h-5 w-5 text-slate-400 dark:text-slate-500" />
              <p className="mt-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                {searchQuery ? "No matching chats" : "No saved chats yet"}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400 dark:text-slate-500">
                {searchQuery
                  ? "Try a different keyword."
                  : "Start a conversation to save it here."}
              </p>
            </div>
          ) : (
            filteredConversations.map((conv) => {
              const isActive = activeView === "chat" && conv.id === activeId;
              const isEditing = editingId === conv.id;

              return (
                <div
                  key={conv.id}
                  onClick={() => {
                    if (!isEditing) {
                      onSelectConversation(conv.id);
                      onClose();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (!isEditing && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      onSelectConversation(conv.id);
                      onClose();
                    }
                  }}
                  className={`group flex min-h-[42px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-500 ${
                    isActive
                      ? "border border-indigo-200 bg-indigo-50/90 text-indigo-950 dark:border-indigo-400/30 dark:bg-indigo-600/20 dark:text-white"
                      : "border border-transparent text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-white/5"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <MessageSquare
                      className={`h-4 w-4 shrink-0 ${
                        isActive
                          ? "text-indigo-600 dark:text-sky-400"
                          : "text-slate-400 dark:text-slate-500"
                      }`}
                    />
                    {isEditing ? (
                      <input
                        type="text"
                        value={editingTitle}
                        autoFocus
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        onKeyDown={(e) => {
                          e.stopPropagation();
                          if (e.key === "Enter") commitRename(conv.id);
                          if (e.key === "Escape") {
                            setEditingId(null);
                            setEditingTitle("");
                          }
                        }}
                        onBlur={() => commitRename(conv.id)}
                        className="w-full rounded-md border border-indigo-400 bg-white px-2 py-0.5 text-xs text-slate-900 focus:outline-none dark:bg-[#080d21] dark:text-white"
                        aria-label="Rename conversation"
                      />
                    ) : (
                      <span className="truncate font-medium">{conv.title}</span>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => startEditing(conv, e)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
                        aria-label={`Rename ${conv.title}`}
                        title="Rename chat"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteConversation(conv.id);
                        }}
                        className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-100 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-400"
                        aria-label={`Delete ${conv.title}`}
                        title="Delete chat"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        commitRename(conv.id);
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded-lg text-emerald-600 hover:bg-emerald-500/15 dark:text-emerald-400"
                      aria-label="Save title"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Footer Controls */}
        <div className="border-t border-slate-200/80 p-3 space-y-1 dark:border-indigo-500/20">
          {conversations.length > 0 && (
            <button
              type="button"
              onClick={onRequestClearAll}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-rose-500 dark:text-rose-400 dark:hover:bg-rose-500/10"
            >
              <Trash2 className="h-4 w-4 shrink-0" />
              <span>Clear all conversations</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <span className="flex items-center gap-2.5">
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-amber-400" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
              <span>{theme === "dark" ? "Light Mode" : "Dark Navy Mode"}</span>
            </span>
            <span className="text-xs text-slate-400 dark:text-slate-500">
              {theme === "dark" ? "Dark" : "Light"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onClose();
            }}
            className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 ${
              activeView === "settings"
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-600/20 dark:text-sky-300"
                : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/5"
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onOpenAbout();
              onClose();
            }}
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-200 dark:hover:bg-white/5"
          >
            <Info className="h-4 w-4 shrink-0" />
            <span>About IntelliChat</span>
          </button>

          {/* User Profile Section */}
          <button
            type="button"
            onClick={() => {
              onOpenSettings();
              onClose();
            }}
            className="mt-2 flex w-full items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 text-left transition-colors hover:border-indigo-300 hover:bg-slate-100/80 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-indigo-500/20 dark:bg-[#0e1633]/80 dark:hover:border-sky-400/40 dark:hover:bg-[#141f46]"
          >
            {!avatarFailed ? (
              <img
                src={USER_AVATAR_IMAGE}
                alt={profile.name}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-9 w-9 shrink-0 rounded-full border border-indigo-400/30 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-blue-600 text-white">
                <User className="h-4 w-4" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {profile.name}
              </div>
              <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                {profile.role}
              </div>
            </div>
          </button>
        </div>
      </aside>
    </>
  );
};
