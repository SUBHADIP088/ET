"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, TrendingUp } from "lucide-react";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import SummaryCards from "@/components/dashboard/SummaryCards";

export default function DashboardPage() {
  const [data, setData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    recentTransactions: [],
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboardData() {
      try {
        const response = await fetch("/api/dashboard");
        if (response.ok) {
          const result = await response.json();
          setData({
            totalIncome: result.totalIncome || 0,
            totalExpense: result.totalExpense || 0,
            balance: result.balance || 0,
            recentTransactions: result.recentTransactions || [],
          });
        }
      } catch (error) {
        console.error("Failed to fetch dashboard data:", error);
      } finally {
        setLoading(false);
      }
    }
    fetchDashboardData();
  }, []);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-20 sm:space-y-8 sm:p-6 md:p-8">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Your balances, income, spending, and recent activity at a glance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/investments"
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900"
          >
            <TrendingUp size={15} strokeWidth={2.5} />
            Investments
          </Link>
          <Link
            href="/expenses"
            className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:bg-slate-800"
          >
            <Plus size={15} strokeWidth={2.5} />
            Add Transaction
          </Link>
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
          <RecentTransactions transactions={data.recentTransactions} />
        </>
      )}
    </div>
  );
}
