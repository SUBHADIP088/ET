"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Wallet,
  User,
  Lock,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  Clock,
} from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [isPendingApproval, setIsPendingApproval] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setIsPendingApproval(false);

    const trimmedUsername = username.trim().toLowerCase();
    if (!trimmedUsername) {
      setError("Please enter your username.");
      return;
    }
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: trimmedUsername, password }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.code === "PENDING_APPROVAL") {
          setIsPendingApproval(true);
        }
        setError(data.error || "Sign in failed. Please check your credentials.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5">
        <div
          data-debit-card="true"
          className="relative overflow-hidden bg-gradient-to-br from-[#172542] via-[#201E46] to-[#341948] px-6 py-7 text-white sm:px-8"
        >
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-400/25 blur-3xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-indigo-200 ring-1 ring-white/20 backdrop-blur-md">
              <Wallet size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">
                Welcome Back
              </h1>
              <p className="mt-0.5 text-xs font-medium text-white/70">
                Sign in with your username and password
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6 sm:p-8" noValidate>
          {error && (
            <div
              className={`flex items-start gap-2.5 rounded-2xl p-3.5 text-xs font-bold ring-1 ${
                isPendingApproval
                  ? "bg-amber-50 text-amber-800 ring-amber-200"
                  : "bg-rose-50 text-rose-700 ring-rose-200"
              }`}
            >
              {isPendingApproval ? (
                <Clock size={16} className="mt-0.5 shrink-0" />
              ) : (
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
              )}
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Username
            </label>
            <div className="relative">
              <User
                size={16}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter your username"
                className="min-h-[48px] w-full rounded-2xl bg-slate-50 py-3 pl-11 pr-4 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Password
            </label>
            <div className="relative">
              <Lock
                size={16}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="min-h-[48px] w-full rounded-2xl bg-slate-50 py-3 pl-11 pr-12 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] disabled:opacity-50"
          >
            <LogIn size={16} strokeWidth={2.5} />
            {submitting ? "Signing In..." : "Sign In"}
          </button>

          <p className="pt-1 text-center text-xs font-semibold text-slate-500">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="font-extrabold text-indigo-600 hover:underline"
            >
              Request Access (Sign Up)
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
}
