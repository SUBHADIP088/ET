"use client";

import { Bell, User, Menu } from "lucide-react";
import { usePathname } from "next/navigation";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Dashboard Overview",
  "/expenses": "Transactions",
  "/investments": "Investments",
  "/analytics": "Analytics & Budgets",
  "/settings": "Settings",
};

export default function Header({ onMenuClick }: { onMenuClick: () => void }) {
  const pathname = usePathname();
  const pageTitle =
    ROUTE_TITLES[pathname] ||
    (pathname.startsWith("/investments")
      ? "Investments"
      : pathname.startsWith("/expenses")
      ? "Transactions"
      : pathname.startsWith("/analytics")
      ? "Analytics & Budgets"
      : pathname.startsWith("/settings")
      ? "Settings"
      : "Overview");

  return (
    <header className="fixed left-0 right-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md transition-all duration-300 sm:px-8 md:left-64">
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-xl p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 md:hidden"
          aria-label="Open menu"
        >
          <Menu size={20} strokeWidth={2.5} />
        </button>
        <div>
          <h2 className="text-sm font-extrabold tracking-tight text-slate-900">
            {pageTitle}
          </h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <button
          className="relative rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          aria-label="Notifications"
        >
          <Bell size={18} strokeWidth={2.5} />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-indigo-500 ring-2 ring-white" />
        </button>

        <div className="mx-1 h-6 w-px bg-slate-200" />

        <div className="flex cursor-pointer items-center gap-2.5 rounded-full py-1 pl-1 pr-2.5 transition-colors hover:bg-slate-50">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-indigo-600 to-violet-500 text-white shadow-sm">
            <User size={15} strokeWidth={2.5} />
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-extrabold leading-none text-slate-900">
              Subhadip
            </p>
            <p className="mt-1 text-[10px] font-semibold leading-none text-slate-500">
              Personal Account
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
