"use client";

import { useEffect, useState } from "react";
import { Bot, KeyRound, Copy, Check, RefreshCw, Trash2, Eye, EyeOff } from "lucide-react";

export default function ChatGptPluginCard() {
  const [hasKey, setHasKey] = useState(false);
  const [keyPrefix, setKeyPrefix] = useState<string | null>(null);
  const [freshKey, setFreshKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [origin, setOrigin] = useState("http://localhost:3000");
  const [hideAssistant, setHideAssistant] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
      setHideAssistant(localStorage.getItem("hideChatGptAssistant") === "true");
    }
    fetch("/api/chatgpt/api-key")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setHasKey(Boolean(d.hasKey));
          setKeyPrefix(d.keyPrefix || null);
        }
      })
      .catch(() => {});
  }, []);

  async function handleGenerateKey() {
    try {
      setBusy(true);
      const res = await fetch("/api/chatgpt/api-key", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setFreshKey(data.apiKey);
        setHasKey(true);
        setKeyPrefix(data.keyPrefix);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleRevokeKey() {
    if (!window.confirm("Revoke your ChatGPT Plugin API key?")) return;
    try {
      setBusy(true);
      const res = await fetch("/api/chatgpt/api-key", { method: "DELETE" });
      if (res.ok) {
        setFreshKey(null);
        setHasKey(false);
        setKeyPrefix(null);
      }
    } finally {
      setBusy(false);
    }
  }

  function handleToggleAssistant() {
    const next = !hideAssistant;
    setHideAssistant(next);
    localStorage.setItem("hideChatGptAssistant", next ? "true" : "false");
    window.dispatchEvent(new Event("et:chatgpt-visibility-changed"));
  }

  function copyValue(field: string, value: string) {
    navigator.clipboard?.writeText(value);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1800);
  }

  const mcpUrl = `${origin}/api/mcp`;
  const openapiUrl = `${origin}/api/openapi.json`;
  const manifestUrl = `${origin}/.well-known/ai-plugin.json`;

  return (
    <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
            <Bot size={19} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              ChatGPT Plugin &amp; Custom GPT Actions
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Connect ChatGPT directly to your balances, budgets, transactions, and investments.
            </p>
          </div>
        </div>
        <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-600 ring-1 ring-emerald-200">
          OpenAPI 3.1 Ready
        </span>
      </div>

      <div className="space-y-4 p-5 sm:p-6">
        {/* Show / Hide Floating Ask ChatGPT Button */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              {hideAssistant ? (
                <EyeOff size={16} strokeWidth={2.5} />
              ) : (
                <Eye size={16} strokeWidth={2.5} />
              )}
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                Floating &ldquo;Ask ChatGPT&rdquo; Button
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                {hideAssistant
                  ? "Currently hidden across all pages."
                  : "Currently visible in the bottom corner on all pages."}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleToggleAssistant}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition active:scale-95 ${
              hideAssistant
                ? "bg-emerald-600 text-white shadow-sm hover:bg-emerald-500"
                : "bg-slate-200 text-slate-700 hover:bg-rose-100 hover:text-rose-700"
            }`}
          >
            {hideAssistant ? (
              <>
                <Eye size={13} strokeWidth={2.5} />
                Show Ask ChatGPT
              </>
            ) : (
              <>
                <EyeOff size={13} strokeWidth={2.5} />
                Hide Ask ChatGPT
              </>
            )}
          </button>
        </div>

        {/* ChatGPT MCP Connector Server URL */}
        <div className="rounded-2xl bg-indigo-50/60 p-4 ring-1 ring-indigo-200/80">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
            ChatGPT Connector (MCP Server URL — Auto-Discovers OAuth)
          </p>
          <div className="mt-1.5 flex items-center justify-between gap-2">
            <code className="truncate text-xs font-extrabold text-slate-900">
              {mcpUrl}
            </code>
            <button
              type="button"
              onClick={() => copyValue("mcp", mcpUrl)}
              className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200"
            >
              {copiedField === "mcp" ? (
                <span className="inline-flex items-center gap-1 text-emerald-600">
                  <Check size={12} /> Copied
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <Copy size={12} /> Copy
                </span>
              )}
            </button>
          </div>
          <p className="mt-1.5 text-[11px] font-medium text-slate-500">
            Paste this URL into ChatGPT → Settings → Connectors → Create, choose Dynamic Client Registration (DCR), and sign in to approve.
          </p>
        </div>

        {/* Schema & Manifest URLs */}
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              OpenAPI Schema URL (for Custom GPT Actions)
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate text-xs font-bold text-indigo-600">
                {openapiUrl}
              </code>
              <button
                type="button"
                onClick={() => copyValue("openapi", openapiUrl)}
                className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200"
              >
                {copiedField === "openapi" ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Check size={12} /> Copied
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Copy size={12} /> Copy
                  </span>
                )}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70">
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">
              Plugin Manifest URL
            </p>
            <div className="mt-1.5 flex items-center justify-between gap-2">
              <code className="truncate text-xs font-bold text-indigo-600">
                {manifestUrl}
              </code>
              <button
                type="button"
                onClick={() => copyValue("manifest", manifestUrl)}
                className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 ring-1 ring-slate-200"
              >
                {copiedField === "manifest" ? (
                  <span className="inline-flex items-center gap-1 text-emerald-600">
                    <Check size={12} /> Copied
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1">
                    <Copy size={12} /> Copy
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Newly Generated Key Banner (shown once) */}
        {freshKey && (
          <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-200">
            <p className="text-xs font-extrabold text-emerald-700">
              Copy your Bearer API Key now (shown only once):
            </p>
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
              <code className="break-all text-xs font-extrabold text-slate-900">
                {freshKey}
              </code>
              <button
                type="button"
                onClick={() => copyValue("key", freshKey)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-extrabold text-white"
              >
                {copiedField === "key" ? <Check size={13} /> : <Copy size={13} />}
                {copiedField === "key" ? "Copied!" : "Copy Key"}
              </button>
            </div>
          </div>
        )}

        {/* API Key Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <KeyRound size={16} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-xs font-extrabold text-slate-900">
                {hasKey ? `Active Key: ${keyPrefix}` : "No API key generated yet"}
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                In ChatGPT Custom GPT Actions, select Authentication: API Key (Bearer).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={handleGenerateKey}
              data-debit-card="true"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            >
              <RefreshCw size={13} strokeWidth={2.5} />
              {hasKey ? "Rotate Key" : "Generate API Key"}
            </button>
            {hasKey && (
              <button
                type="button"
                disabled={busy}
                onClick={handleRevokeKey}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-extrabold text-rose-600 ring-1 ring-rose-200 transition hover:bg-rose-100 disabled:opacity-50"
              >
                <Trash2 size={13} strokeWidth={2.5} />
                Revoke
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
