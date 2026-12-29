"use client";

import { useEffect, useState } from "react";
import { User, Menu, LogOut, ShieldCheck } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/expenses": "Expenses & Income",
  "/investments": "Investments Portfolio",
  "/analytics": "Analytics & Insights",
  "/settings": "Settings",
};

interface CurrentUser {
  name: string;
  username: string;
  role: "admin" | "user";
}

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    try {
      setLoggingOut(true);
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const pageTitle =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith("/investments")
      ? "Investments Portfolio"
      : pathname.startsWith("/expenses")
      ? "Expenses & Income"
      : pathname.startsWith("/analytics")
      ? "Analytics & Insights"
      : pathname.startsWith("/settings")
      ? "Settings"
      : "Dashboard");

  const displayName = user?.name
    ? user.name.charAt(0).toUpperCase() + user.name.slice(1)
    : "Account";

  return (
    <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl transition-all duration-300 sm:px-8 md:left-64">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden"
          aria-label="Open menu"
        >
          <Menu size={20} strokeWidth={2.4} />
        </button>

        {/* Mobile Brand Monogram matching Fintech Header */}
        <div className="flex items-center gap-2.5 md:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 text-xs font-black tracking-tight text-white shadow-md shadow-violet-500/25">
            ET
          </div>
          <span className="text-sm font-extrabold tracking-tight text-slate-900">
            ET · {pageTitle}
          </span>
        </div>

        {/* Desktop Page Title */}
        <div className="hidden md:block">
          <h2 className="text-sm font-extrabold tracking-tight text-slate-900">
            {pageTitle}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="flex items-center gap-2.5 rounded-full py-1 pl-1 pr-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-500 via-violet-500 to-purple-500 text-white shadow-sm ring-2 ring-violet-400/30">
            {user?.role === "admin" ? (
              <ShieldCheck size={15} strokeWidth={2.5} />
            ) : (
              <User size={15} strokeWidth={2.5} />
            )}
          </div>
          <div className="hidden sm:block">
            <p className="text-[10px] font-semibold leading-none text-slate-500">
              Hello,
            </p>
            <p className="mt-0.5 text-xs font-extrabold leading-none text-slate-900">
              {displayName}!
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title="Sign Out"
          className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-700 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200 disabled:opacity-50"
        >
          <LogOut size={14} strokeWidth={2.5} />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
