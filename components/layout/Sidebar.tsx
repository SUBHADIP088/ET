"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Receipt,
  TrendingUp,
  BarChart3,
  Settings,
  X,
  ChevronRight,
} from "lucide-react";

const menuItems = [
  { name: "Dashboard", href: "/", icon: LayoutDashboard },
  { name: "Expenses", href: "/expenses", icon: Receipt },
  { name: "Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Investments", href: "/investments", icon: TrendingUp },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function Sidebar({
  isOpen,
  setIsOpen,
}: {
  isOpen: boolean;
  setIsOpen: (val: boolean) => void;
}) {
  const pathname = usePathname();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm transition-opacity md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      <aside
        className={`fixed left-0 top-0 z-50 flex h-screen w-64 flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 ${
          isOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Brand Header */}
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
          <Link
            href="/"
            onClick={() => setIsOpen(false)}
            className="flex items-center gap-3"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-purple-600 text-xs font-black tracking-tight text-white shadow-md shadow-violet-500/25">
              ET
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-slate-900 leading-none">
                ET · Expense Tracker
              </h1>
              <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-none">
                Personal Finance
              </p>
            </div>
          </Link>
          <button
            onClick={() => setIsOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 md:hidden"
          >
            <X size={18} strokeWidth={2.5} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5 overflow-y-auto p-4">
          <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
            Navigation
          </p>
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className={`group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-bold transition-all ${
                  isActive
                    ? "bg-emerald-50 text-emerald-600 shadow-sm ring-1 ring-emerald-200/70"
                    : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    size={18}
                    strokeWidth={isActive ? 2.5 : 2}
                    className={
                      isActive
                        ? "text-emerald-600"
                        : "text-slate-400 transition-colors group-hover:text-slate-700"
                    }
                  />
                  {item.name}
                </span>
                {isActive && (
                  <ChevronRight
                    size={14}
                    strokeWidth={2.5}
                    className="text-emerald-500"
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Accent Card */}
        <div className="p-4">
          <div
            data-debit-card="true"
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#172542] via-[#201E46] to-[#341948] p-4 text-white shadow-lg ring-1 ring-violet-400/25"
          >
            <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-violet-400/25 blur-2xl" />
            <p className="relative text-xs font-extrabold tracking-wide text-white">
              Smart Finance Hub
            </p>
            <p className="relative mt-1 text-[11px] font-medium leading-relaxed text-white/70">
              Track expenses, budgets, and active investments in one place.
            </p>
          </div>
        </div>
      </aside>
    </>
  );
}
