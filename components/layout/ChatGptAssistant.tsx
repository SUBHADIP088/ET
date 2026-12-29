"use client";

import { useState, useRef, useEffect } from "react";
import { Sparkles, X, Send, Bot } from "lucide-react";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const QUICK_PROMPTS = [
  "My balance & summary",
  "Monthly budget status",
  "Active investments",
  "Top spending categories",
];

export default function ChatGptAssistant() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const syncVisibility = () => {
      setHidden(localStorage.getItem("hideChatGptAssistant") === "true");
    };
    syncVisibility();
    window.addEventListener("et:chatgpt-visibility-changed", syncVisibility);
    window.addEventListener("storage", syncVisibility);
    return () => {
      window.removeEventListener("et:chatgpt-visibility-changed", syncVisibility);
      window.removeEventListener("storage", syncVisibility);
    };
  }, []);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      text: 'Hi! I\'m your ET ChatGPT Finance Assistant. Ask about your balance, budget, or investments—or type "add expense 450 Food Lunch" to log instantly.',
    },
  ]);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, open]);

  async function sendMessage(text: string) {
    const clean = text.trim();
    if (!clean || sending) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: clean,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);

    try {
      const res = await fetch("/api/chatgpt/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: clean }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: data.reply || data.error || "Something went wrong.",
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: "Network error reaching the assistant. Please try again.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  if (hidden) return null;

  return (
    <>
      {/* Floating AI Launcher Button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open ChatGPT Finance Assistant"
          data-debit-card="true"
          className="fixed bottom-20 left-4 z-40 flex h-12 items-center gap-2 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-indigo-600 px-4 text-xs font-extrabold text-white shadow-xl shadow-teal-500/30 ring-1 ring-white/25 transition hover:scale-105 active:scale-95 md:bottom-6 md:left-auto md:right-6"
        >
          <Sparkles size={16} strokeWidth={2.5} />
          <span className="hidden sm:inline">Ask ChatGPT</span>
        </button>
      )}

      {/* Drawer */}
      {open && (
        <div className="fixed bottom-20 right-3 left-3 z-50 flex max-h-[72vh] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-200 sm:left-auto sm:right-6 sm:w-96 md:bottom-6">
          {/* Header */}
          <div
            data-debit-card="true"
            className="flex items-center justify-between bg-gradient-to-r from-[#172542] via-[#1B2B4B] to-[#11434A] px-4 py-3.5 text-white"
          >
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/30">
                <Bot size={17} strokeWidth={2.5} />
              </div>
              <div>
                <p className="text-xs font-extrabold leading-none">
                  ET · ChatGPT Assistant
                </p>
                <p className="mt-1 text-[10px] font-medium text-slate-300 leading-none">
                  Live MongoDB finance insights
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-white/10 p-1.5 text-white/80 transition hover:bg-white/20 hover:text-white"
              aria-label="Close assistant"
            >
              <X size={16} strokeWidth={2.5} />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${
                  m.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  data-debit-card={m.role === "user" ? "true" : undefined}
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs font-medium leading-relaxed ${
                    m.role === "user"
                      ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white"
                      : "bg-slate-100 text-slate-800"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex justify-start">
                <div className="rounded-2xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-500">
                  Thinking...
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 px-3 py-2 [&::-webkit-scrollbar]:hidden">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q)}
                className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-bold text-slate-600 transition hover:bg-indigo-50 hover:text-indigo-600 disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-100 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder='Ask or type "add expense 200 Food Tea"...'
              className="min-h-[40px] flex-1 rounded-xl bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              data-debit-card="true"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm transition hover:opacity-95 disabled:opacity-40"
              aria-label="Send message"
            >
              <Send size={15} strokeWidth={2.5} />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
