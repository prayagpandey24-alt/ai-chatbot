import React, { useEffect } from "react";
import { BookOpen, Code2, Globe2, ShieldCheck, Sparkles, X } from "lucide-react";
import { AI_MASCOT_IMAGE } from "../types/chat";

interface AboutModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ open, onClose }) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const capabilities = [
    {
      icon: Code2,
      title: "Code & Debugging",
      detail: "Generate, refactor, and debug algorithms with syntax-highlighted code blocks.",
    },
    {
      icon: BookOpen,
      title: "Academic & Study Help",
      detail: "Break down complex computer science, math, and science topics into clear steps.",
    },
    {
      icon: Globe2,
      title: "English & Hinglish",
      detail: "Natural multilingual conversations, language translation, and polished email drafting.",
    },
    {
      icon: ShieldCheck,
      title: "Server-Protected AI",
      detail: "All Google Gemini requests run through a secure Express backend with persistent history.",
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-indigo-500/25 dark:bg-[#0d142c]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200/80 px-6 py-4 dark:border-indigo-500/20">
          <div className="flex items-center gap-3">
            <img
              src={AI_MASCOT_IMAGE}
              alt="IntelliChat Assistant"
              referrerPolicy="no-referrer"
              className="h-10 w-10 rounded-xl border border-indigo-500/30 object-cover"
            />
            <div>
              <h2
                id="about-modal-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                About IntelliChat
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ask. Learn. Explore.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
            aria-label="Close About IntelliChat"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-6">
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            <strong className="font-semibold text-slate-900 dark:text-white">
              IntelliChat – AI Chatbot Assistant
            </strong>{" "}
            is a full-stack conversational workspace powered by{" "}
            <strong className="font-semibold text-indigo-600 dark:text-sky-400">
              Google Gemini
            </strong>
            . Designed for students, developers, and everyday productivity, it remembers context
            across follow-up questions and saves your conversations persistently.
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {capabilities.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-indigo-500/20 dark:bg-[#121a38]/70"
                >
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                    <Icon className="h-4 w-4 text-indigo-600 dark:text-sky-400" />
                    <span>{item.title}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.detail}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-4 text-xs text-slate-500 dark:border-indigo-500/20 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-violet-500 dark:text-sky-400" />
              Powered by Google Gemini · React + Express
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white transition-all hover:from-violet-500 hover:to-blue-500 focus-visible:outline-2 focus-visible:outline-indigo-500 whitespace-nowrap shrink-0"
            >
              Back to Workspace
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
