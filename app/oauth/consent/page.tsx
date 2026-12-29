"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ShieldCheck, CheckCircle2, XCircle, Bot } from "lucide-react";

function OAuthConsentInner() {
  const searchParams = useSearchParams();
  const [approving, setApproving] = useState(false);
  const [error, setError] = useState("");

  const clientId = searchParams.get("client_id") || "ChatGPT Connector";
  const redirectUri = searchParams.get("redirect_uri") || "";
  const state = searchParams.get("state") || "";
  const codeChallenge = searchParams.get("code_challenge") || "";
  const codeChallengeMethod = searchParams.get("code_challenge_method") || "S256";
  const scope = searchParams.get("scope") || "finance:read finance:write";

  async function handleApprove() {
    try {
      setApproving(true);
      setError("");
      const res = await fetch("/api/oauth/authorize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          client_id: clientId,
          redirect_uri: redirectUri,
          state,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod,
          scope,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.redirectTo) {
        setError(data.error || "Failed to authorize connector.");
        setApproving(false);
        return;
      }
      window.location.href = data.redirectTo;
    } catch {
      setError("Network error while authorizing.");
      setApproving(false);
    }
  }

  function handleDeny() {
    if (!redirectUri) {
      window.location.href = "/";
      return;
    }
    try {
      const target = new URL(redirectUri);
      target.searchParams.set("error", "access_denied");
      if (state) target.searchParams.set("state", state);
      window.location.href = target.toString();
    } catch {
      window.location.href = "/";
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B1120] px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5">
        <div
          data-debit-card="true"
          className="relative overflow-hidden bg-gradient-to-br from-[#172542] via-[#201E46] to-[#11434A] px-6 py-7 text-white sm:px-8"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-teal-400/20 blur-3xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-emerald-300 ring-1 ring-white/20 backdrop-blur-md">
              <Bot size={24} strokeWidth={2.4} />
            </div>
            <div>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                Connect ChatGPT
              </h1>
              <p className="text-xs font-medium text-slate-300">
                ET · Expense Tracker MCP Authorization
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-6 sm:p-8">
          <p className="text-sm font-medium leading-relaxed text-slate-700">
            <strong className="font-extrabold text-slate-900">ChatGPT</strong>{" "}
            wants permission to connect to your ET Expense Tracker account.
          </p>

          <div className="space-y-2 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Requested Permissions
            </p>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <ShieldCheck size={15} className="text-emerald-500" />
              View your balances, monthly budgets, transactions &amp; investments
            </div>
            <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
              <ShieldCheck size={15} className="text-emerald-500" />
              Log new expenses, income, and investments on your behalf
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 p-3 text-xs font-bold text-rose-600 ring-1 ring-rose-200">
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              disabled={approving || !redirectUri}
              onClick={handleApprove}
              data-debit-card="true"
              className="flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 px-5 text-sm font-extrabold text-white shadow-lg transition hover:opacity-95 disabled:opacity-50"
            >
              <CheckCircle2 size={16} strokeWidth={2.5} />
              {approving ? "Connecting..." : "Approve & Connect"}
            </button>
            <button
              type="button"
              disabled={approving}
              onClick={handleDeny}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-slate-100 px-5 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50"
            >
              <XCircle size={16} strokeWidth={2.5} />
              Deny
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function OAuthConsentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#0B1120] text-sm font-bold text-slate-400">
          Loading authorization...
        </div>
      }
    >
      <OAuthConsentInner />
    </Suspense>
  );
}
