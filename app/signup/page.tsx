"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Wallet,
  User,
  AtSign,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  Circle,
  AlertCircle,
  ShieldCheck,
  Clock,
} from "lucide-react";
import { checkPasswordRules } from "@/lib/passwordRules";

export default function SignupPage() {
  const [username, setUsername] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");

  const pw = checkPasswordRules(password);
  const passwordsMatch =
    confirmPassword.length > 0 && password === confirmPassword;
  const cleanUsername = username.trim().toLowerCase();
  const usernameValid = /^[a-z0-9_.-]{3,30}$/.test(cleanUsername);
  const canSubmit = usernameValid && pw.isValid && passwordsMatch;

  const strengthColor =
    pw.score <= 1
      ? "bg-rose-500"
      : pw.score === 2
      ? "bg-orange-500"
      : pw.score === 3
      ? "bg-amber-500"
      : pw.score === 4
      ? "bg-blue-500"
      : "bg-emerald-500";

  const strengthTextColor =
    pw.score <= 1
      ? "text-rose-600"
      : pw.score === 2
      ? "text-orange-600"
      : pw.score === 3
      ? "text-amber-600"
      : pw.score === 4
      ? "text-blue-600"
      : "text-emerald-600";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!usernameValid) {
      setError(
        "Username must be 3–30 characters using only letters, numbers, _, ., or -."
      );
      return;
    }
    if (!pw.isValid) {
      setError("Please satisfy all password requirements before continuing.");
      return;
    }
    if (!passwordsMatch) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: cleanUsername,
          name: name.trim() || cleanUsername,
          password,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Could not create account.");
        return;
      }

      setSubmittedMessage(
        data.message ||
          "Account created! Waiting for admin approval before you can sign in."
      );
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
          <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="relative flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-indigo-200 ring-1 ring-white/20 backdrop-blur-md">
              <Wallet size={22} strokeWidth={2.5} />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tight text-white">
                Create Account
              </h1>
              <p className="mt-0.5 text-xs font-medium text-white/70">
                New signups require admin approval to access
              </p>
            </div>
          </div>
        </div>

        {submittedMessage ? (
          <div className="space-y-5 p-6 text-center sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <Clock size={30} strokeWidth={2.2} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-extrabold text-slate-900">
                Waiting for Admin Approval
              </h2>
              <p className="text-xs font-medium leading-relaxed text-slate-600">
                {submittedMessage}
              </p>
            </div>
            <Link
              href="/login"
              className="flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-slate-900 px-6 text-sm font-extrabold text-white transition hover:bg-slate-800"
            >
              Back to Sign In
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-6 sm:p-8" noValidate>
            {error && (
              <div className="flex items-start gap-2.5 rounded-2xl bg-rose-50 p-3.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Username */}
            <div>
              <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Username
              </label>
              <div className="relative">
                <AtSign
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  autoComplete="username"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. rahul_99"
                  className="min-h-[48px] w-full rounded-2xl bg-slate-50 py-3 pl-11 pr-4 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
              {username.length > 0 && !usernameValid && (
                <p className="mt-1 text-[11px] font-bold text-rose-600">
                  3–30 chars: letters, numbers, _, ., - only (no spaces).
                </p>
              )}
            </div>

            {/* Display Name */}
            <div>
              <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Display Name{" "}
                <span className="font-semibold lowercase tracking-normal text-slate-400">
                  (optional)
                </span>
              </label>
              <div className="relative">
                <User
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your display name"
                  className="min-h-[48px] w-full rounded-2xl bg-slate-50 py-3 pl-11 pr-4 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:text-sm"
                />
              </div>
            </div>

            {/* Password + Live Strength & Rules */}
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
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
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

              <div className="mt-2.5 space-y-2 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/80">
                <div className="flex items-center justify-between text-[11px] font-extrabold">
                  <span className="text-slate-500">Password Strength</span>
                  <span className={password ? strengthTextColor : "text-slate-400"}>
                    {password ? pw.label : "Not entered"}
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1.5">
                  {[1, 2, 3, 4, 5].map((step) => (
                    <div
                      key={step}
                      className={`h-1.5 rounded-full transition-all ${
                        password && pw.score >= step
                          ? strengthColor
                          : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
                <ul className="grid grid-cols-1 gap-1 pt-1 text-[11px] font-semibold sm:grid-cols-2">
                  {[
                    { ok: pw.minLength, text: "8+ characters" },
                    { ok: pw.hasUpper, text: "1 uppercase (A-Z)" },
                    { ok: pw.hasLower, text: "1 lowercase (a-z)" },
                    { ok: pw.hasNumber, text: "1 number (0-9)" },
                    { ok: pw.hasSpecial, text: "1 special (!@#$...)" },
                  ].map((rule) => (
                    <li
                      key={rule.text}
                      className={`flex items-center gap-1.5 ${
                        rule.ok ? "text-emerald-600" : "text-slate-400"
                      }`}
                    >
                      {rule.ok ? (
                        <CheckCircle2 size={13} strokeWidth={2.5} />
                      ) : (
                        <Circle size={13} strokeWidth={2} />
                      )}
                      <span>{rule.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Confirm Password
              </label>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className="min-h-[48px] w-full rounded-2xl bg-slate-50 py-3 pl-11 pr-12 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
                  aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirm ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {confirmPassword.length > 0 && (
                <p
                  className={`mt-1.5 flex items-center gap-1 text-[11px] font-bold ${
                    passwordsMatch ? "text-emerald-600" : "text-rose-600"
                  }`}
                >
                  {passwordsMatch ? (
                    <>
                      <CheckCircle2 size={12} /> Passwords match
                    </>
                  ) : (
                    <>
                      <AlertCircle size={12} /> Passwords do not match
                    </>
                  )}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting || !canSubmit}
              className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 text-sm font-extrabold text-white shadow-lg shadow-indigo-500/25 transition hover:from-indigo-500 hover:to-violet-500 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <ShieldCheck size={16} strokeWidth={2.5} />
              {submitting ? "Submitting Request..." : "Create Account"}
            </button>

            <p className="pt-1 text-center text-xs font-semibold text-slate-500">
              Already approved?{" "}
              <Link
                href="/login"
                className="font-extrabold text-indigo-600 hover:underline"
              >
                Sign In
              </Link>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
