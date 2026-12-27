"use client";

import { useState } from "react";
import { User, Bell, Shield, Save, Palette, Moon, Sun, Sparkles } from "lucide-react";
import { useTheme } from "@/app/ThemeProvider";

export default function SettingsPage() {
  const { isDarkMode, toggleDarkMode, isColorGrade, toggleColorGrade } = useTheme();
  const [name, setName] = useState("Subhadip ");
  const [email, setEmail] = useState("paiksubhadip@gmail.com");
  const [notifications, setNotifications] = useState(true);

  function handleSave() {
    alert("Settings saved successfully.");
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-4 sm:p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-2 text-sm font-medium text-slate-500">
          Manage your account settings, website theme, and preferences.
        </p>
      </div>

      <div className="space-y-6">
        {/* Appearance & Theme */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
          <div className="flex items-center gap-3 border-b border-slate-50 bg-slate-50/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 ring-4 ring-white">
              <Palette size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Appearance &amp; Theme
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Customize the look and color grade across the entire website.
              </p>
            </div>
          </div>

          <div className="divide-y divide-slate-100 p-6 sm:p-8">
            {/* Color Grade Theme Button */}
            <div className="flex flex-col gap-4 pb-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-900 text-indigo-200 shadow-md ring-1 ring-indigo-400/30">
                  <Sparkles size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Debit-Card Color Grade Theme
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Apply the metallic gradient &amp; glass color grade across all pages, cards, sidebar, and header.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleColorGrade}
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                  isColorGrade
                    ? "bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600 text-white shadow-md shadow-indigo-500/25"
                    : "bg-slate-900 text-white hover:bg-slate-800"
                }`}
              >
                <Sparkles size={14} strokeWidth={2.5} />
                {isColorGrade ? "Color Grade ON · Turn Off" : "Apply Color Grade"}
              </button>
            </div>

            {/* Dark Mode Button */}
            <div className="flex flex-col gap-4 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-amber-300 shadow-md ring-1 ring-slate-700">
                  {isDarkMode ? (
                    <Moon size={18} strokeWidth={2.5} />
                  ) : (
                    <Sun size={18} strokeWidth={2.5} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900">Dark Mode</p>
                  <p className="mt-1 text-xs font-medium text-slate-500">
                    Switch the entire website between clean Light Mode and Obsidian Dark Mode.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={toggleDarkMode}
                className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold transition active:scale-95 ${
                  isDarkMode
                    ? "bg-amber-500 text-slate-950 shadow-md shadow-amber-500/25 hover:bg-amber-400"
                    : "bg-slate-900 text-white hover:bg-slate-800"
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

        {/* Profile */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
          <div className="flex items-center gap-3 border-b border-slate-50 bg-slate-50/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 ring-4 ring-white">
              <User size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Personal Information</h2>
              <p className="text-xs font-medium text-slate-500">
                Update your photo and personal details.
              </p>
            </div>
          </div>
          <div className="space-y-5 p-6 sm:p-8">
            <div className="grid gap-2 sm:grid-cols-3 sm:items-center">
              <label className="text-sm font-bold text-slate-700">Full Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:col-span-2"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-3 sm:items-center">
              <label className="text-sm font-bold text-slate-700">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl bg-slate-50 px-4 py-2.5 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:col-span-2"
              />
            </div>
          </div>
        </section>

        {/* Notifications */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
          <div className="flex items-center gap-3 border-b border-slate-50 bg-slate-50/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-4 ring-white">
              <Bell size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Notifications</h2>
              <p className="text-xs font-medium text-slate-500">
                Choose what you want to be notified about.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between p-6 sm:p-8">
            <div>
              <p className="text-sm font-bold text-slate-900">Weekly Expense Reminders</p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Receive an email summary of your spending.
              </p>
            </div>
            <button
              onClick={() => setNotifications(!notifications)}
              className={`relative h-6 w-11 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 ${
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

        {/* Security */}
        <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
          <div className="flex items-center gap-3 border-b border-slate-50 bg-slate-50/50 p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-4 ring-white">
              <Shield size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Security</h2>
              <p className="text-xs font-medium text-slate-500">Keep your account safe.</p>
            </div>
          </div>
          <div className="flex items-center justify-between p-6 sm:p-8">
            <div>
              <p className="text-sm font-bold text-slate-900">Password</p>
              <p className="mt-1 text-xs font-medium text-slate-500">
                Last changed 3 months ago.
              </p>
            </div>
            <button className="rounded-xl bg-slate-50 px-4 py-2 text-sm font-bold text-slate-700 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100">
              Update
            </button>
          </div>
        </section>
      </div>

      <div className="flex justify-end pt-4">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
        >
          <Save size={16} strokeWidth={2.5} />
          Save Preferences
        </button>
      </div>
    </div>
  );
}
