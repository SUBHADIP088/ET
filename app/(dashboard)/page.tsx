"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Target, TrendingUp, TrendingDown } from "lucide-react";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import SummaryCards from "@/components/dashboard/SummaryCards";
import {
  Investment,
  isInvestmentActive,
  getNetInvested,
  getInvestmentProfit,
  formatINR,
} from "@/components/investments/types";

interface TransactionItem {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  description?: string;
  notes?: string;
  type?: "expense" | "income";
}

export default function DashboardPage() {
  const [data, setData] = useState<{
    totalIncome: number;
    totalExpense: number;
    balance: number;
    recentTransactions: TransactionItem[];
  }>({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    recentTransactions: [],
  });
  const [monthlyBudgetLimit, setMonthlyBudgetLimit] = useState(0);
  const [activePortfolioValue, setActivePortfolioValue] = useState(0);
  const [activePortfolioProfit, setActivePortfolioProfit] = useState(0);
  const [activeHoldingsCount, setActiveHoldingsCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const currentMonthLabel = now.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const currentMonthName = now.toLocaleDateString("en-IN", { month: "long" });
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0
  ).getDate();
  const daysLeft = Math.max(daysInMonth - now.getDate(), 0);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const monthNum = now.getMonth() + 1;
        const yearNum = now.getFullYear();

        const [dashRes, invRes, budgetRes] = await Promise.all([
          fetch("/api/dashboard"),
          fetch("/api/investments"),
          fetch(`/api/monthly-budget?month=${monthNum}&year=${yearNum}`),
        ]);

        if (dashRes.ok) {
          const result = await dashRes.json();
          setData({
            totalIncome: result.totalIncome || 0,
            totalExpense: result.totalExpense || 0,
            balance: result.balance || 0,
            recentTransactions: result.recentTransactions || [],
          });
        }

        if (invRes.ok) {
          const invList: Investment[] = await invRes.json();
          if (Array.isArray(invList)) {
            const active = invList.filter(isInvestmentActive);
            const invested = active.reduce((s, i) => s + getNetInvested(i), 0);
            const profit = active.reduce((s, i) => s + getInvestmentProfit(i), 0);
            setActiveHoldingsCount(active.length);
            setActivePortfolioProfit(profit);
            setActivePortfolioValue(invested + profit);
          }
        }

        if (budgetRes.ok) {
          const bData = await budgetRes.json();
          const weeks = Array.isArray(bData?.weeks) ? bData.weeks : [];
          const totalLimit = weeks.reduce(
            (sum: number, w: { budget?: number }) => sum + (Number(w.budget) || 0),
            0
          );
          setMonthlyBudgetLimit(totalLimit);
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboardData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Compute current-month spending from recentTransactions
  const currentMonthSpent = data.recentTransactions
    .filter((t) => {
      if (t.type === "income") return false;
      const d = new Date(t.date);
      return (
        d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
      );
    })
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);

  const budgetPct =
    monthlyBudgetLimit > 0
      ? Math.min((currentMonthSpent / monthlyBudgetLimit) * 100, 100)
      : 0;
  const budgetRemaining = monthlyBudgetLimit - currentMonthSpent;
  const isOverBudget = monthlyBudgetLimit > 0 && budgetRemaining < 0;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-24 sm:space-y-7 sm:p-6 md:p-8">
      {/* Month Header matching Fintech Dashboard */}
      <div className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {currentMonthLabel}
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-500 sm:text-sm">
            Your balances, monthly budget, portfolio, and recent activity.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-3xl bg-white py-20 text-slate-500 shadow-sm ring-1 ring-slate-900/5">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="mt-3 text-sm font-bold">Loading dashboard...</p>
        </div>
      ) : (
        <>
          <SummaryCards
            totalIncome={data.totalIncome}
            totalExpense={data.totalExpense}
            balance={data.balance}
          />

          {/* LIVE MONTHLY BUDGET + ACTIVE PORTFOLIO SNAPSHOT */}
          <div className="grid gap-5 md:grid-cols-2">
            {/* Monthly Budget Progress Card (Screenshot 1 Style) */}
            <div className="flex flex-col justify-between rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                    <Target size={17} strokeWidth={2.5} />
                  </div>
                  <h2 className="text-sm font-extrabold text-slate-900 sm:text-base">
                    {currentMonthName} Budget
                  </h2>
                </div>
                <Link
                  href="/analytics"
                  className="inline-flex items-center gap-1 text-xs font-extrabold text-blue-600 hover:underline"
                >
                  Manage
                  <ArrowUpRight size={13} strokeWidth={2.5} />
                </Link>
              </div>

              {monthlyBudgetLimit > 0 ? (
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        isOverBudget ? "text-rose-500" : "text-slate-900"
                      }`}
                    >
                      {Math.round(
                        (currentMonthSpent / monthlyBudgetLimit) * 100
                      )}
                      % spent
                    </span>
                    <span className="text-xs font-semibold text-slate-500 tabular-nums">
                      ₹{currentMonthSpent.toLocaleString("en-IN")} of ₹
                      {monthlyBudgetLimit.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      style={{ width: `${Math.max(budgetPct, 2)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        isOverBudget
                          ? "bg-gradient-to-r from-rose-500 to-red-500"
                          : "bg-gradient-to-r from-violet-500 via-pink-500 to-amber-400"
                      }`}
                    />
                  </div>

                  <p className="text-xs font-medium text-slate-500 tabular-nums">
                    {isOverBudget
                      ? `Over budget by ₹${Math.abs(budgetRemaining).toLocaleString("en-IN")}`
                      : `₹${budgetRemaining.toLocaleString("en-IN")} remaining`}{" "}
                    · {daysLeft} {daysLeft === 1 ? "day" : "days"} left
                  </p>
                </div>
              ) : (
                <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
                  <div>
                    <p className="text-xs font-bold text-slate-800">
                      Spent ₹{currentMonthSpent.toLocaleString("en-IN")} this month
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                      Set weekly budgets in Analytics to track progress.
                    </p>
                  </div>
                  <Link
                    href="/analytics"
                    className="shrink-0 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-extrabold text-indigo-600"
                  >
                    Set Budget
                  </Link>
                </div>
              )}
            </div>

            {/* Active Investments Snapshot Card (Screenshot 3 Accent) */}
            <div
              data-debit-card="true"
              className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#1D1E42] via-[#152D40] to-[#11434A] p-5 text-white shadow-xl ring-1 ring-teal-400/25 sm:p-6"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-teal-400/20 blur-3xl" />
              <div className="relative flex items-center justify-between gap-3">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-slate-300/80">
                  Active Investments
                </p>
                <Link
                  href="/investments"
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-[11px] font-extrabold text-teal-200 ring-1 ring-white/15 transition hover:bg-white/20"
                >
                  Portfolio
                  <ArrowUpRight size={12} strokeWidth={2.5} />
                </Link>
              </div>

              <div className="relative mt-3 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-2xl font-black tracking-tight text-white tabular-nums sm:text-3xl">
                    {formatINR(activePortfolioValue)}
                  </p>
                  <p className="mt-1 text-xs font-medium text-slate-300/80">
                    {activeHoldingsCount}{" "}
                    {activeHoldingsCount === 1
                      ? "active holding"
                      : "active holdings"}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold ring-1 backdrop-blur-sm tabular-nums ${
                    activePortfolioProfit >= 0
                      ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30"
                      : "bg-rose-500/15 text-rose-300 ring-rose-400/30"
                  }`}
                >
                  {activePortfolioProfit >= 0 ? (
                    <TrendingUp size={12} strokeWidth={2.5} />
                  ) : (
                    <TrendingDown size={12} strokeWidth={2.5} />
                  )}
                  {formatINR(activePortfolioProfit, true)}
                </span>
              </div>
            </div>
          </div>

          <RecentTransactions transactions={data.recentTransactions} />
        </>
      )}
    </div>
  );
}
