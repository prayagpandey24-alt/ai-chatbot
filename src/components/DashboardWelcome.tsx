import React, { useState } from "react";
import {
  ArrowRight,
  Bot,
  CheckCircle2,
  Code2,
  GraduationCap,
  Rocket,
  Sparkles,
  WifiOff,
  Zap,
} from "lucide-react";
import { AI_MASCOT_IMAGE, type HealthStatus } from "../types/chat";

interface DashboardWelcomeProps {
  health: HealthStatus | null;
  onQuickPrompt: (title: string, prompt: string) => void;
}

const QUICK_ACTIONS = [
  {
    id: "instant-answers",
    title: "Get Instant Answers",
    description: "Clear, accurate explanations for science, tech, and everyday questions.",
    prompt:
      "Explain how HTTPS encryption and TLS handshakes keep my browser data safe step by step in simple terms.",
    icon: Zap,
    accent: "from-sky-500 to-blue-600",
  },
  {
    id: "learn-anything",
    title: "Learn Anything",
    description: "Master tough concepts in English or Hinglish with examples and analogies.",
    prompt:
      "Teach me Dynamic Programming from scratch with 2 easy-to-understand examples and time complexity comparison.",
    icon: GraduationCap,
    accent: "from-violet-500 to-indigo-600",
  },
  {
    id: "write-debug-code",
    title: "Write & Debug Code",
    description: "Build clean functions, fix bugs, and inspect algorithms across languages.",
    prompt:
      "Write a clean TypeScript binary search function with edge-case handling, unit test cases, and explain how it works.",
    icon: Code2,
    accent: "from-indigo-500 to-cyan-500",
  },
  {
    id: "boost-productivity",
    title: "Boost Your Productivity",
    description: "Draft emails, college applications, study plans, and polished documents.",
    prompt:
      "Draft a polite, professional email to my professor requesting feedback on my final-year Computer Science project proposal.",
    icon: Rocket,
    accent: "from-fuchsia-500 to-violet-600",
  },
];

export const DashboardWelcome: React.FC<DashboardWelcomeProps> = ({
  health,
  onQuickPrompt,
}) => {
  const [imageError, setImageError] = useState(false);

  const isOnline = health?.ok && health?.geminiConfigured;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-center px-4 py-8 sm:px-6 lg:py-12">
      {/* AI Mascot Illustration */}
      <div className="relative mb-6">
        <div className="absolute -inset-3 rounded-3xl bg-gradient-to-tr from-violet-600/25 via-indigo-500/20 to-sky-500/25 blur-xl dark:from-violet-600/35 dark:to-sky-400/30" />
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white/80 p-1.5 shadow-xl backdrop-blur-md dark:border-indigo-400/30 dark:bg-[#0e1532]/90">
          {!imageError ? (
            <img
              src={AI_MASCOT_IMAGE}
              alt="IntelliChat AI Robot Assistant"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-32 w-32 rounded-2xl object-cover sm:h-36 sm:w-36"
            />
          ) : (
            <div className="flex h-32 w-32 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 via-indigo-700 to-blue-700 text-white sm:h-36 sm:w-36">
              <Bot className="h-14 w-14" />
            </div>
          )}
        </div>
      </div>

      {/* Live Status & Powered by Google Gemini (Unboxed clean metadata line) */}
      <div className="mb-4 flex flex-wrap items-center justify-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
        {isOnline ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Online</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-400">
            <WifiOff className="h-3.5 w-3.5" />
            <span>{health ? "API Key Required" : "Checking Connection..."}</span>
          </span>
        )}
        <span aria-hidden="true" className="text-slate-400 dark:text-slate-500">
          ·
        </span>
        <span className="inline-flex items-center gap-1.5 text-indigo-700 dark:text-sky-300">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Powered by Google Gemini</span>
        </span>
      </div>

      {/* Main Heading & Subtitle */}
      <h1 className="font-display text-center text-3xl font-bold tracking-tight text-balance text-slate-900 dark:text-white sm:text-4xl">
        Welcome to IntelliChat!
      </h1>
      <p className="mt-2.5 max-w-xl text-center text-base text-slate-600 dark:text-slate-300">
        Your AI-powered assistant, always here to help.
      </p>

      {/* Four Quick Action Cards */}
      <div className="mt-8 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => onQuickPrompt(action.title, action.prompt)}
              className="group relative flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/80 p-5 text-left shadow-sm backdrop-blur-md transition-all duration-150 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-lg hover:shadow-indigo-500/10 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:border-indigo-500/20 dark:bg-[#0f1736]/75 dark:hover:border-sky-400/45 dark:hover:bg-[#141e44]/90 dark:hover:shadow-blue-500/15"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${action.accent} text-white shadow-md shadow-indigo-500/20`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowRight className="h-4 w-4 text-slate-400 transition-transform duration-150 group-hover:translate-x-1 group-hover:text-indigo-600 dark:text-slate-500 dark:group-hover:text-sky-400" />
                </div>
                <h2 className="font-display mt-4 text-base font-semibold text-slate-900 dark:text-white">
                  {action.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {action.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
