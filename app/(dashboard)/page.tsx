"use client";

import { useEffect, useState } from "react";
import RecentTransactions from "@/components/dashboard/RecentTransactions";
import SummaryCards from "@/components/dashboard/SummaryCards";

export default function DashboardPage() {
  const [data, setData] = useState({
    totalIncome: 0,
    totalExpense: 0,
    balance: 0,
    recentTransactions: []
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
            recentTransactions: result.recentTransactions || []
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
    <main className="min-h-screen p-6 bg-slate-50 text-slate-900">
      <div className="flex flex-col gap-6 max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        
        {loading ? (
          <div className="py-12 text-center text-slate-500 font-medium">Loading dashboard...</div>
        ) : (
          <>
            <SummaryCards 
              totalIncome={data.totalIncome} 
              totalExpense={data.totalExpense} 
              balance={data.balance} 
            />
            <div className="mt-8">
              <RecentTransactions transactions={data.recentTransactions} />
            </div>
          </>
        )}
      </div>
    </main>
  );
}