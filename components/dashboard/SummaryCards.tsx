import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Plus,
  ArrowDownToLine,
  BarChart3,
  Briefcase,
} from "lucide-react";

interface SummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export default function SummaryCards({
  totalIncome,
  totalExpense,
  balance,
}: SummaryCardsProps) {
  const savingsRate =
    totalIncome > 0 ? ((balance / totalIncome) * 100).toFixed(1) : "0.0";
  const isPositive = balance >= 0;

  const quickActions = [
    {
      label: "Add Expense",
      href: "/expenses",
      icon: Plus,
      bg: "from-violet-500 to-purple-600 shadow-violet-500/30 ring-violet-400/30",
    },
    {
      label: "Add Income",
      href: "/expenses",
      icon: ArrowDownToLine,
      bg: "from-emerald-500 to-teal-600 shadow-emerald-500/30 ring-emerald-400/30",
    },
    {
      label: "Investments",
      href: "/investments",
      icon: Briefcase,
      bg: "from-cyan-500 to-teal-600 shadow-cyan-500/30 ring-cyan-400/30",
    },
    {
      label: "Analytics",
      href: "/analytics",
      icon: BarChart3,
      bg: "from-blue-500 to-indigo-600 shadow-blue-500/30 ring-blue-400/30",
    },
  ];

  return (
    <div className="space-y-6">
      {/* SIGNATURE HERO TOTAL BALANCE CARD (Indigo-Navy -> Plum Gradient) */}
      <div
        data-debit-card="true"
        className="relative overflow-hidden rounded-[24px] bg-gradient-to-br from-[#172542] via-[#201E46] to-[#341948] p-6 text-white shadow-2xl ring-1 ring-violet-400/30 sm:p-7"
      >
        {/* Ambient Glow Orbs */}
        <div className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-fuchsia-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-indigo-400/20 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.01)_45%,rgba(255,255,255,0)_65%)]" />

        <div className="relative space-y-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-300/80">
              Total Balance
            </p>
            <p className="mt-1.5 text-3xl font-black tracking-tight text-white tabular-nums sm:text-4xl">
              ₹{balance.toLocaleString("en-IN")}
            </p>
            <div className="mt-3 flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ring-1 backdrop-blur-sm ${
                  isPositive
                    ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30"
                    : "bg-rose-500/15 text-rose-300 ring-rose-400/30"
                }`}
              >
                {isPositive ? "+" : ""}
                {savingsRate}% net savings rate
              </span>
            </div>
          </div>

          {/* 3-Column Inline Metrics Row */}
          <div className="grid grid-cols-3 gap-3 border-t border-white/10 pt-4 sm:gap-6">
            <div>
              <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-300/80">
                <TrendingUp size={12} className="shrink-0 text-emerald-400" />
                <span className="truncate">Total Income</span>
              </p>
              <p className="mt-1 text-sm font-extrabold text-white tabular-nums sm:text-lg">
                ₹{totalIncome.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="border-l border-white/10 pl-3 sm:pl-5">
              <p className="flex items-center gap-1 text-[11px] font-semibold text-slate-300/80">
                <TrendingDown size={12} className="shrink-0 text-rose-400" />
                <span className="truncate">Total Expenses</span>
              </p>
              <p className="mt-1 text-sm font-extrabold text-white tabular-nums sm:text-lg">
                ₹{totalExpense.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="border-l border-white/10 pl-3 sm:pl-5">
              <p className="truncate text-[11px] font-semibold text-slate-300/80">
                Net Savings
              </p>
              <p
                className={`mt-1 text-sm font-extrabold tabular-nums sm:text-lg ${
                  isPositive ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                ₹{balance.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 4 CIRCULAR FINTECH QUICK ACTIONS */}
      <div className="grid grid-cols-4 gap-3 sm:gap-4">
        {quickActions.map((action) => {
          const Icon = action.icon;
          return (
            <Link
              key={action.label}
              href={action.href}
              className="group flex flex-col items-center gap-2 rounded-2xl py-2 text-center transition hover:opacity-95 active:scale-95"
            >
              <div
                data-debit-card="true"
                className={`flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-br text-white shadow-lg ring-1 transition-transform group-hover:-translate-y-0.5 sm:h-14 sm:w-14 ${action.bg}`}
              >
                <Icon size={20} strokeWidth={2.4} />
              </div>
              <span className="text-[11px] font-bold text-slate-700 sm:text-xs">
                {action.label}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
