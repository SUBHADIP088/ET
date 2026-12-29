"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Bell,
  Shield,
  Palette,
  Moon,
  Sun,
  Sparkles,
  LogOut,
  UserCheck,
  UserX,
  Trash2,
  Clock,
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from "lucide-react";
import { useTheme } from "@/app/ThemeProvider";
import ChatGptPluginCard from "@/components/settings/ChatGptPluginCard";

interface CurrentUser {
  userId: string;
  name: string;
  username: string;
  role: "admin" | "user";
  status: string;
}

interface ManagedUser {
  _id: string;
  name: string;
  username: string;
  role: "admin" | "user";
  status: "pending" | "approved" | "rejected";
  createdAt?: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const { isDarkMode, toggleDarkMode, isColorGrade, toggleColorGrade } =
    useTheme();

  const [currentUser, setCurrentUser] = useState<CurrentUser | null>(null);
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [notifications, setNotifications] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setCurrentUser(data.user);
          if (data.user.role === "admin") {
            loadAdminUsers();
          }
        }
      })
      .catch(() => {});
  }, []);

  async function loadAdminUsers() {
    try {
      setLoadingUsers(true);
      const res = await fetch("/api/admin/users");
      if (res.ok) {
        const list = await res.json();
        setUsers(Array.isArray(list) ? list : []);
      }
    } finally {
      setLoadingUsers(false);
    }
  }

  async function handleUpdateUserStatus(
    id: string,
    status: "approved" | "rejected"
  ) {
    try {
      setBusyUserId(id);
      const res = await fetch(`/api/admin/users/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to update user.");
        return;
      }
      await loadAdminUsers();
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleDeleteUser(id: string, username: string) {
    if (!window.confirm(`Remove account @${username}?`)) return;
    try {
      setBusyUserId(id);
      const res = await fetch(`/api/admin/users/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        alert(err.error || "Failed to delete user.");
        return;
      }
      await loadAdminUsers();
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const pendingUsers = users.filter(
    (u) => u.role !== "admin" && u.status === "pending"
  );
  const otherUsers = users.filter(
    (u) => u.role !== "admin" && u.status !== "pending"
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 pb-24 sm:space-y-8 sm:p-6 md:p-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Settings
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Manage your website theme, account details, and signup approvals.
          </p>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-rose-500 active:scale-95"
        >
          <LogOut size={16} strokeWidth={2.5} />
          Sign Out
        </button>
      </div>

      {/* ADMIN APPROVAL QUEUE (VISIBLE ONLY TO ADMIN) */}
      {currentUser?.role === "admin" && (
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
                <ShieldCheck size={19} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Admin Approval Center
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Approve or decline new signup requests before users can sign in.
                </p>
              </div>
            </div>
            <span className="rounded-xl bg-amber-50 px-3 py-1 text-xs font-extrabold text-amber-700 ring-1 ring-amber-200">
              {pendingUsers.length} Pending
            </span>
          </div>

          <div className="space-y-5 p-5 sm:p-6">
            {loadingUsers ? (
              <p className="text-xs font-bold text-slate-500">Loading users...</p>
            ) : pendingUsers.length === 0 ? (
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 text-xs font-bold text-slate-500 ring-1 ring-slate-200/70">
                <CheckCircle2 size={18} className="text-emerald-500" />
                No pending signup requests right now.
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600">
                  Pending Approval Requests
                </p>
                {pendingUsers.map((u) => (
                  <div
                    key={u._id}
                    className="flex flex-col justify-between gap-3 rounded-2xl bg-amber-50/60 p-4 ring-1 ring-amber-200/80 sm:flex-row sm:items-center"
                  >
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {u.name}
                      </p>
                      <p className="text-xs font-semibold text-slate-600">
                        @{u.username}
                      </p>
                      {u.createdAt && (
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <Clock size={11} />
                          Requested{" "}
                          {new Date(u.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busyUserId === u._id}
                        onClick={() => handleUpdateUserStatus(u._id, "approved")}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-500 active:scale-95 disabled:opacity-50 sm:flex-none"
                      >
                        <UserCheck size={14} strokeWidth={2.5} />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyUserId === u._id}
                        onClick={() => handleUpdateUserStatus(u._id, "rejected")}
                        className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-500 active:scale-95 disabled:opacity-50 sm:flex-none"
                      >
                        <UserX size={14} strokeWidth={2.5} />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {otherUsers.length > 0 && (
              <div className="space-y-2.5 border-t border-slate-100 pt-4">
                <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  All Registered Users ({otherUsers.length})
                </p>
                <div className="space-y-2">
                  {otherUsers.map((u) => (
                    <div
                      key={u._id}
                      className="flex flex-col justify-between gap-3 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-200/70 sm:flex-row sm:items-center"
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[10px] font-extrabold uppercase ${
                            u.status === "approved"
                              ? "bg-emerald-100 text-emerald-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {u.status === "approved" ? (
                            <CheckCircle2 size={11} />
                          ) : (
                            <XCircle size={11} />
                          )}
                          {u.status}
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {u.name}
                          </p>
                          <p className="text-xs font-medium text-slate-500">
                            @{u.username}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {u.status === "approved" ? (
                          <button
                            type="button"
                            disabled={busyUserId === u._id}
                            onClick={() =>
                              handleUpdateUserStatus(u._id, "rejected")
                            }
                            className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-rose-100 hover:text-rose-700 disabled:opacity-50"
                          >
                            Revoke
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={busyUserId === u._id}
                            onClick={() =>
                              handleUpdateUserStatus(u._id, "approved")
                            }
                            className="rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-200 disabled:opacity-50"
                          >
                            Approve
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busyUserId === u._id}
                          onClick={() => handleDeleteUser(u._id, u.username)}
                          className="rounded-xl bg-white p-2 text-slate-500 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          title="Delete User"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      )}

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
                <p className="text-sm font-extrabold text-white">Midnight Fintech Dark</p>
                <p className="mt-1 text-xs font-medium leading-relaxed text-white/70">
                  Deep navy-slate fintech dark theme with emerald & violet accents across every page.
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
                  Midnight Dark ON · Switch to Light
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

      {/* CHATGPT PLUGIN & CUSTOM GPT ACTIONS */}
      <ChatGptPluginCard />

      {/* PROFILE & PREFERENCES */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5 lg:col-span-7">
          <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <User size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Signed-In Account
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Your authenticated profile and access level.
              </p>
            </div>
          </div>
          <div className="space-y-4 p-5 sm:p-6">
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Full Name
              </label>
              <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 ring-1 ring-slate-200">
                {currentUser?.name || "Loading..."}
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-500">
                Username
              </label>
              <div className="rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 ring-1 ring-slate-200">
                {currentUser?.username ? `@${currentUser.username}` : "Loading..."}
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <span className="rounded-lg bg-indigo-50 px-3 py-1 text-xs font-extrabold uppercase text-indigo-700 ring-1 ring-indigo-200">
                Role: {currentUser?.role || "user"}
              </span>
              <span className="rounded-lg bg-emerald-50 px-3 py-1 text-xs font-extrabold uppercase text-emerald-700 ring-1 ring-emerald-200">
                Status: {currentUser?.status || "approved"}
              </span>
            </div>
          </div>
        </section>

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
                  Receive a summary of your spending.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifications(!notifications)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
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
                  Session protected with signed HttpOnly cookies.
                </p>
              </div>
            </div>
            <div className="p-5 sm:p-6">
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-xs font-extrabold text-slate-700 ring-1 ring-inset ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut size={14} strokeWidth={2.5} />
                Sign Out of This Device
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
