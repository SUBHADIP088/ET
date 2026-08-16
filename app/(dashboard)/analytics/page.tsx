"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  Wallet,
  TrendingDown,
  PiggyBank,
  Target,
  AlertCircle,
  CheckCircle2,
  Calendar,
  BarChart3,
} from "lucide-react";

interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
}

interface Week {
  id: string;
  weekNumber: number;
  startDate: string;
  endDate: string;
  budget: number;
}

interface MonthlyBudget {
  year: number;
  month: number;
  salary: number;
  weeks: Week[];
}

interface YearlyMonthData {
  month: number;
  salary: number;
  spent: number;
  saved: number;
}

type View = "summary" | "calendar" | "yearly";

export default function AnalyticsPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyBudget | null>(null);
  const [yearlyData, setYearlyData] = useState<YearlyMonthData[]>([]);
  const [salary, setSalary] = useState("");
  const [weeks, setWeeks] = useState<Week[]>([]);
  
  // View & Date State
  const [view, setView] = useState<View>("summary");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear, selectedMonth]);

  async function loadData() {
    try {
      setLoading(true);
      const [expensesResponse, budgetResponse, yearlyResponse] = await Promise.all([
        fetch("/api/expenses"),
        fetch(`/api/monthly-budget?year=${selectedYear}&month=${selectedMonth}`),
        fetch(`/api/yearly-data?year=${selectedYear}`)
      ]);

      const expensesData = await expensesResponse.json();
      const budgetData = await budgetResponse.json();
      
      let yearlyMonthData = [];
      try {
        yearlyMonthData = await yearlyResponse.json();
      } catch (e) {
        console.error("Failed to parse yearly data", e);
      }

      setExpenses(expensesData);
      setMonthlyData(budgetData);
      setYearlyData(Array.isArray(yearlyMonthData) ? yearlyMonthData : []);
      setSalary(String(budgetData.salary || ""));
      setWeeks(budgetData.weeks || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  async function saveData() {
    if (!monthlyData) return;
    try {
      setSaving(true);
      const response = await fetch("/api/monthly-budget", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          year: monthlyData.year,
          month: monthlyData.month,
          salary: Number(salary) || 0,
          weeks,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to save data");
      }

      const data = await response.json();
      setMonthlyData(data);
      setSalary(String(data.salary || ""));
      setWeeks(data.weeks || []);

      await loadData();
    } catch (error) {
      console.error(error);
      alert("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  /* --------------------------------
     MONTHLY EXPENSES
  -------------------------------- */
  const monthlyExpenses = useMemo(() => {
    if (!monthlyData) return [];
    return expenses.filter((expense) => {
      const date = new Date(expense.date);
      return (
        date.getFullYear() === monthlyData.year &&
        date.getMonth() + 1 === monthlyData.month
      );
    });
  }, [expenses, monthlyData]);

  const monthlySpent = monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const monthlySalary = Number(salary) || 0;
  const monthlySavings = monthlySalary - monthlySpent;

  /* --------------------------------
     WEEKLY SPENDING
  -------------------------------- */
  function getWeekSpent(week: Week) {
    const start = new Date(week.startDate);
    const end = new Date(week.endDate);
    end.setHours(23, 59, 59, 999);

    return expenses
      .filter((expense) => {
        const date = new Date(expense.date);
        return date >= start && date <= end;
      })
      .reduce((sum, expense) => sum + expense.amount, 0);
  }

  function getWeekBalance(week: Week) {
    return week.budget - getWeekSpent(week);
  }

  /* --------------------------------
     DAILY SPENDING
  -------------------------------- */
  function getDaySpent(date: Date) {
    return expenses
      .filter((expense) => {
        const expenseDate = new Date(expense.date);
        return (
          expenseDate.getFullYear() === date.getFullYear() &&
          expenseDate.getMonth() === date.getMonth() &&
          expenseDate.getDate() === date.getDate()
        );
      })
      .reduce((sum, expense) => sum + expense.amount, 0);
  }

  /* --------------------------------
     CALENDAR
  -------------------------------- */
  function getCalendarDays() {
    if (!monthlyData) return [];
    const firstDay = new Date(monthlyData.year, monthlyData.month - 1, 1);
    const lastDay = new Date(monthlyData.year, monthlyData.month, 0);
    const days: Date[] = [];
    const startingDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

    for (let i = 0; i < startingDay; i++) {
      const date = new Date(firstDay);
      date.setDate(firstDay.getDate() - (startingDay - i));
      days.push(date);
    }
    for (let i = 1; i <= lastDay.getDate(); i++) {
      days.push(new Date(monthlyData.year, monthlyData.month - 1, i));
    }
    while (days.length % 7 !== 0) {
      const last = days[days.length - 1];
      const next = new Date(last);
      next.setDate(last.getDate() + 1);
      days.push(next);
    }
    return days;
  }

  function findWeekForDate(date: Date) {
    return weeks.find((week) => {
      const start = new Date(week.startDate);
      const end = new Date(week.endDate);
      return date >= start && date <= end;
    });
  }

  function updateWeekBudget(index: number, value: string) {
    setWeeks((current) =>
      current.map((week, i) =>
        i === index ? { ...week, budget: Number(value) || 0 } : week
      )
    );
  }

  if (loading) {
    return (
      <div className="flex h-[80vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-medium">Loading your analytics...</p>
        </div>
      </div>
    );
  }

  if (!monthlyData) {
    return (
      <div className="flex h-[80vh] items-center justify-center p-4">
        <p className="text-center font-medium text-slate-500">Failed to load monthly data.</p>
      </div>
    );
  }

  const monthName = new Date(monthlyData.year, monthlyData.month - 1).toLocaleDateString("en-IN", {
    month: "long",
  });
  const calendarDays = getCalendarDays();
  const yearsList = Array.from({ length: 7 }, (_, i) => new Date().getFullYear() - 3 + i);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:space-y-8 sm:p-6 md:p-8">
      {/* HEADER ROW */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {view === 'yearly' ? `${selectedYear} Overview` : `${monthName} ${selectedYear}`}
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500 sm:mt-2">
            Analyze your spending patterns, track budgets, and manage your savings.
          </p>
        </div>
        
        {/* CONTROLS (Toggles + Date + Save) */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-900/5 sm:flex-none">
            <select 
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="cursor-pointer appearance-none bg-transparent px-2 py-1.5 text-sm font-bold text-slate-700 outline-none hover:text-indigo-600 sm:px-3"
            >
              {yearsList.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
            {view !== "yearly" && (
              <>
                <div className="h-4 w-px bg-slate-200" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="cursor-pointer appearance-none bg-transparent px-2 py-1.5 text-sm font-bold text-slate-700 outline-none hover:text-indigo-600 sm:px-3"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(0, i).toLocaleDateString('en-IN', { month: 'short' })}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>

          <button
            onClick={saveData}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition-all hover:scale-105 hover:from-indigo-600 hover:to-violet-700 active:scale-95 disabled:pointer-events-none disabled:opacity-50 sm:w-auto"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* VIEW SEGMENTED CONTROL */}
      <div className="flex w-full overflow-hidden rounded-xl bg-slate-200/50 p-1 md:w-fit">
        {[
          { id: "summary", label: "Summary", icon: BarChart3 },
          { id: "calendar", label: "Calendar", icon: Calendar },
          { id: "yearly", label: "Yearly", icon: CalendarDays },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = view === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setView(tab.id as View)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all duration-200 sm:px-6 md:flex-none ${
                isActive
                  ? "bg-white text-indigo-600 shadow-sm ring-1 ring-slate-900/5"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon size={16} className={isActive ? "text-indigo-500" : "text-slate-400"} />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* SALARY WIDGET (Summary & Calendar Views) */}
      {view !== "yearly" && (
        <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Wallet size={24} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900">Total Income</h2>
              <p className="text-xs font-medium text-slate-500 sm:text-sm">
                Set your expected salary for {monthName}.
              </p>
            </div>
          </div>
          <div className="relative w-full sm:w-64">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">
              ₹
            </span>
            <input
              type="number"
              min="0"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              onWheel={(e) => (e.target as HTMLInputElement).blur()}
              placeholder="0.00"
              className="w-full rounded-xl bg-slate-50 py-3 pl-9 pr-4 text-lg font-bold text-slate-900 shadow-inner outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-600 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            />
          </div>
        </div>
      )}

      {/* ================= SUMMARY VIEW ================= */}
      {view === "summary" && (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* BIG METRICS */}
          <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
            <SummaryCard
              title="Monthly Salary"
              value={monthlySalary}
              icon={<Wallet size={22} />}
              colorClass="bg-blue-50 text-blue-600 ring-blue-100"
            />
            <SummaryCard
              title="Total Spent"
              value={monthlySpent}
              icon={<TrendingDown size={22} />}
              colorClass="bg-rose-50 text-rose-600 ring-rose-100"
              valueClass="text-rose-600"
            />
            <SummaryCard
              title="Remaining Savings"
              value={monthlySavings}
              icon={<PiggyBank size={22} />}
              colorClass={monthlySavings >= 0 ? "bg-emerald-50 text-emerald-600 ring-emerald-100" : "bg-rose-50 text-rose-600 ring-rose-100"}
              valueClass={monthlySavings >= 0 ? "text-emerald-600" : "text-rose-600"}
            />
          </div>

          {/* WEEKLY BUDGETS SECTION */}
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
            <div className="border-b border-slate-100 p-5 sm:px-8 sm:py-6">
              <div className="flex items-center gap-3">
                <Target className="text-indigo-500" size={24} />
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Weekly Budgets</h2>
                  <p className="mt-1 text-xs text-slate-500 sm:text-sm">Manage your spending limits week by week.</p>
                </div>
              </div>
            </div>
            
            <div className="divide-y divide-slate-50">
              {weeks.map((week, index) => {
                const spent = getWeekSpent(week);
                const balance = week.budget - spent;
                const isOver = balance < 0;

                const percentSpent = week.budget > 0 ? (spent / week.budget) * 100 : 0;
                const barWidth = Math.min(percentSpent, 100);

                return (
                  <div key={week.id} className="p-5 transition hover:bg-slate-50/50 sm:p-6 sm:px-8">
                    <div className="grid gap-5 md:grid-cols-12 md:gap-6 md:items-center">
                      
                      {/* Week Details */}
                      <div className="md:col-span-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                            {week.weekNumber}
                          </span>
                          <p className="font-bold text-slate-900">Week {week.weekNumber}</p>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {formatDate(week.startDate)} — {formatDate(week.endDate)}
                        </p>
                      </div>

                      {/* Progress Bar (Visualizer) */}
                      <div className="md:col-span-4">
                        <div className="mb-1.5 flex items-end justify-between">
                          <span className="text-xs font-bold text-slate-500">Usage</span>
                          <span className={`text-xs font-bold ${isOver ? 'text-rose-600' : 'text-slate-700'}`}>
                            {percentSpent.toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${isOver ? 'bg-rose-500' : 'bg-indigo-500'}`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>

                      {/* Input & Stats */}
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:col-span-5">
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">
                            Budget
                          </label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={week.budget}
                              onChange={(e) => updateWeekBudget(index, e.target.value)}
                              onWheel={(e) => (e.target as HTMLInputElement).blur()}
                              className="w-full rounded-lg bg-slate-50 py-2 pl-6 pr-2 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <p className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-400 sm:mb-1">Spent</p>
                          <p className="py-0 text-sm font-bold text-slate-900 sm:py-2">
                            ₹{spent.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <p className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-400 sm:mb-1">Balance</p>
                          <div className={`flex items-center gap-1.5 py-0 text-sm font-bold sm:py-2 ${isOver ? "text-rose-600" : "text-emerald-600"}`}>
                            {isOver ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                            ₹{Math.abs(balance).toLocaleString("en-IN")}
                          </div>
                        </div>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= CALENDAR VIEW ================= */}
      {view === "calendar" && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
            {/* Added overflow-x-auto for mobile horizontal scrolling */}
            <div className="overflow-x-auto">
              <div className="min-w-[700px]">
                {/* Calendar Header */}
                <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                    <div key={day} className="py-4 text-center text-xs font-bold uppercase tracking-wider text-slate-500">
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Grid */}
                <div className="grid grid-cols-7 gap-px border-t border-slate-100 bg-slate-100">
                  {calendarDays.map((date, index) => {
                    const isCurrentMonth = date.getMonth() === monthlyData.month - 1 && date.getFullYear() === monthlyData.year;
                    const isToday = new Date().toDateString() === date.toDateString();
                    const spent = getDaySpent(date);
                    const week = findWeekForDate(date);
                    const weekBalance = week ? getWeekBalance(week) : 0;
                    const hasSpent = spent > 0;

                    return (
                      <div
                        key={index}
                        className={`min-h-[120px] bg-white p-2 transition hover:bg-slate-50 sm:min-h-[140px] sm:p-3 ${!isCurrentMonth ? "opacity-40" : ""}`}
                      >
                        <div className="flex items-center justify-between">
                          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold sm:h-7 sm:w-7 sm:text-sm ${
                            isToday ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "text-slate-700"
                          }`}>
                            {date.getDate()}
                          </span>
                        </div>

                        {isCurrentMonth && hasSpent && (
                          <div className="mt-2 space-y-1 sm:mt-3 sm:space-y-1.5">
                            <div className="rounded-md bg-rose-50 px-1.5 py-1 sm:px-2 sm:py-1.5">
                              <p className="text-[9px] font-bold uppercase tracking-wider text-rose-500 sm:text-[10px]">Spent</p>
                              <p className="text-xs font-bold text-rose-700 sm:text-sm">₹{spent.toLocaleString("en-IN")}</p>
                            </div>
                            {week && (
                              <p className={`text-[10px] font-bold sm:text-[11px] ${weekBalance >= 0 ? "text-emerald-600" : "text-rose-600"}`}>
                                Bal: ₹{Math.abs(weekBalance).toLocaleString("en-IN")}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= YEARLY VIEW ================= */}
      {view === "yearly" && (
        <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
          {Array.isArray(yearlyData) && yearlyData.length > 0 ? (
            <div className="grid gap-4 sm:gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {yearlyData.map((data) => {
                const monthNameString = new Date(0, data.month - 1).toLocaleDateString('en-IN', { month: 'long' });
                const isPositive = data.saved >= 0;
                
                const percentSpent = data.salary > 0 
                  ? (data.spent / data.salary) * 100 
                  : (data.spent > 0 ? 100 : 0);
                
                const barWidth = Math.min(percentSpent, 100);

                return (
                  <div 
                    key={data.month} 
                    className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition-all hover:-translate-y-1 hover:shadow-md hover:ring-slate-900/10 sm:p-6"
                  >
                    {/* Top Section */}
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900">{monthNameString}</h3>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {isPositive ? <PiggyBank size={16} /> : <TrendingDown size={16} />}
                      </div>
                    </div>

                    {/* Visual Bar */}
                    <div className="mb-6">
                      <div className="mb-1.5 flex justify-between text-xs font-bold">
                        <span className="text-slate-500">Usage</span>
                        <span className={isPositive ? 'text-slate-700' : 'text-rose-600'}>{percentSpent.toFixed(0)}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100">
                        <div 
                          className={`h-full rounded-full transition-all duration-1000 ${isPositive ? 'bg-indigo-500' : 'bg-rose-500'}`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="space-y-3">
                      <div className="flex justify-between border-b border-slate-50 pb-3">
                        <span className="text-sm font-semibold text-slate-500">Income</span>
                        <span className="text-sm font-bold text-slate-900">₹{data.salary.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-50 pb-3">
                        <span className="text-sm font-semibold text-slate-500">Spent</span>
                        <span className="text-sm font-bold text-rose-600">₹{data.spent.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between pt-1">
                        <span className="text-sm font-semibold text-slate-500">Saved</span>
                        <span className={`text-base font-extrabold ${isPositive ? "text-emerald-600" : "text-rose-600"}`}>
                          {isPositive ? "+" : "-"}₹{Math.abs(data.saved).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-2xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-900/5">
              <CalendarDays className="mb-4 text-slate-300" size={48} />
              <p className="text-base font-bold text-slate-900">No yearly data available.</p>
              <p className="mt-1 text-sm text-slate-500">Ensure the API endpoint exists and returns data.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ==============================================
   UI COMPONENTS
============================================== */
function SummaryCard({
  title,
  value,
  icon,
  colorClass,
  valueClass = "text-slate-900",
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  colorClass: string;
  valueClass?: string;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition hover:shadow-md sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-slate-500 sm:text-sm">{title}</p>
          <p className={`mt-1 text-2xl font-extrabold tracking-tight sm:mt-2 sm:text-3xl ${valueClass}`}>
            ₹{Math.abs(value).toLocaleString("en-IN")}
          </p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 sm:h-12 sm:w-12 ${colorClass}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

/* ==============================================
   HELPERS
============================================== */
function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}