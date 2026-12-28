"use client";

import { useState } from "react";
import {
  User,
  Bell,
  Shield,
  Save,
  Palette,
  Moon,
  Sun,
  Sparkles,
} from "lucide-react";
import { useTheme } from "@/app/ThemeProvider";

export default function SettingsPage() {
  const { isDarkMode, toggleDarkMode, isColorGrade, toggleColorGrade } =
    useTheme();
  const [name, setName] = useState("Subhadip ");
  const [email, setEmail] = useState("paiksubhadip@gmail.com");
  const [notifications, setNotifications] = useState(true);

  function handleSave() {
    alert("Settings saved successfully.");
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 pb-20 sm:space-y-8 sm:p-6 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Manage your account settings, website theme, and preferences.
          </p>
        </div>
        <button
          onClick={handleSave}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 active:scale-95"
        >
          <Save size={16} strokeWidth={2.5} />
          Save Preferences
        </button>
      </div>

      {/* APPEARANCE & THEME HERO CARDS */}
      <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
        <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <Palette size={18} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Appearance &amp; Theme
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Apply metallic color grading or dark mode across the entire website.
            </p>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:p-6 md:grid-cols-2">
          {/* Color Grade Card */}
          <div
            data-debit-card="true"
            className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 p-5 text-white shadow-lg ring-1 ring-indigo-400/30"
          >
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-indigo-400/25 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-white">
                  Debit-Card Color Grade
                </p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-white/70">
                  Metallic sapphire gradients and frosted glass surfaces across
                  every page.
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-400/20 text-indigo-200 ring-1 ring-indigo-300/30">
                <Sparkles size={18} strokeWidth={2.5} />
              </div>
            </div>
            <button
              type="button"
              onClick={toggleColorGrade}
              className={`relative inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                isColorGrade
                  ? "bg-emerald-400 text-slate-950 hover:bg-emerald-300"
                  : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
              }`}
            >
              <Sparkles size={14} strokeWidth={2.5} />
              {isColorGrade ? "Color Grade ON · Turn Off" : "Apply Color Grade"}
            </button>
          </div>

          {/* Dark Mode Card */}
          <div
            data-debit-card="true"
            className="relative flex flex-col justify-between gap-5 overflow-hidden rounded-2xl bg-gradient-to-br from-zinc-900 via-slate-900 to-neutral-950 p-5 text-white shadow-lg ring-1 ring-white/15"
          >
            <div className="pointer-events-none absolute -right-8 -top-8 h-32 w-32 rounded-full bg-amber-400/20 blur-2xl" />
            <div className="relative flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-white">Dark Mode</p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-white/70">
                  Clean obsidian dark theme with high-contrast text on all
                  pages.
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-400/15 text-amber-300 ring-1 ring-amber-300/30">
                {isDarkMode ? (
                  <Moon size={18} strokeWidth={2.5} />
                ) : (
                  <Sun size={18} strokeWidth={2.5} />
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={toggleDarkMode}
              className={`relative inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                isDarkMode
                  ? "bg-amber-400 text-slate-950 hover:bg-amber-300"
                  : "bg-white/15 text-white ring-1 ring-white/25 hover:bg-white/25"
              }`}
            >
              {isDarkMode ? (
                <>
                  <Sun size={14} strokeWidth={2.5} />
                  Dark Mode ON · Switch to Light
                </>
              ) : (
                <>
                  <Moon size={14} strokeWidth={2.5} />
                  Apply Dark Mode
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* 2-COLUMN GRID FOR PROFILE, NOTIFICATIONS & SECURITY */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile */}
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5 lg:col-span-7">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <User size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Personal Information
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Update your photo and personal details.
              </p>
            </div>
          </div>
          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Full Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>
        </section>

        {/* Notifications + Security */}
        <div className="space-y-6 lg:col-span-5">
          <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                <Bell size={18} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Notifications
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Choose what you want to be notified about.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Weekly Expense Reminders
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Receive an email summary of your spending.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifications(!notifications)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
                  notifications ? "bg-indigo-600" : "bg-slate-200"
                }`}
              >
                <span
                  className={`absolute top-1 inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    notifications ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>
          </section>

          <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                <Shield size={18} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Security
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Keep your account safe.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-between gap-4 p-5 sm:p-6">
              <div>
                <p className="text-sm font-bold text-slate-900">Password</p>
                <p className="mt-0.5 text-xs font-medium text-slate-500">
                  Last changed 3 months ago.
                </p>
              </div>
              <button
                type="button"
                className="rounded-xl bg-slate-50 px-4 py-2 text-xs font-extrabold text-slate-700 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100"
              >
                Update
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
