"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  TrendingDown,
  PiggyBank,
  Target,
  AlertCircle,
  CheckCircle2,
  Calendar,
  BarChart3,
  Wallet,
  Plus,
  ReceiptText,
  X,
  ChevronDown,
  Clock,
  Tag,
  Info,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Plane,
  ShoppingCart,
} from "lucide-react";
import AnalyticsInsightsVisuals from "@/components/analytics/AnalyticsInsightsVisuals";

interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  notes?: string;
  showInWeeklyBudget?: boolean;
  type?: "expense" | "income";
}

interface Income {
  _id: string;
  title: string;
  amount: number;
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
  weeks: Week[];
}

interface YearlyMonthData {
  month: number;
  salary: number;
  spent: number;
  saved: number;
}

interface ExpenseForm {
  title: string;
  amount: string;
  category: string;
  date: string;
  hour: string;
  minute: string;
  ampm: "AM" | "PM";
  notes: string;
  type: "expense" | "income";
  showInWeeklyBudget: boolean;
}

const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Healthcare",
  "Education",
  "Travel",
  "Groceries",
  "Other",
];

const CATEGORY_TILE_STYLES: Record<string, string> = {
  Shopping: "bg-gradient-to-br from-orange-500 to-amber-600 text-white",
  Food: "bg-gradient-to-br from-amber-500 to-yellow-600 text-white",
  Transport: "bg-gradient-to-br from-cyan-500 to-sky-600 text-white",
  Bills: "bg-gradient-to-br from-blue-500 to-indigo-600 text-white",
  Entertainment: "bg-gradient-to-br from-violet-500 to-purple-600 text-white",
  Healthcare: "bg-gradient-to-br from-rose-500 to-pink-600 text-white",
  Education: "bg-gradient-to-br from-indigo-500 to-blue-600 text-white",
  Travel: "bg-gradient-to-br from-teal-500 to-cyan-600 text-white",
  Groceries: "bg-gradient-to-br from-lime-500 to-emerald-600 text-white",
  Other: "bg-gradient-to-br from-slate-600 to-slate-700 text-white",
};

const CATEGORY_ICONS: Record<string, any> = {
  Food: Utensils,
  Transport: Car,
  Shopping: ShoppingBag,
  Bills: Receipt,
  Entertainment: Film,
  Healthcare: HeartPulse,
  Education: GraduationCap,
  Travel: Plane,
  Groceries: ShoppingCart,
  Other: Tag,
};

type View = "summary" | "calendar" | "yearly";

function getInitialForm(passedDate?: Date): ExpenseForm {
  const target = passedDate || new Date();
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, "0");
  const d = String(target.getDate()).padStart(2, "0");
  const dateStr = `${y}-${m}-${d}`;

  let h = new Date().getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  const hour = String(h).padStart(2, "0");
  const roundedMinute = Math.floor(new Date().getMinutes() / 10) * 10;
  const minute = String(roundedMinute).padStart(2, "0");

  return {
    title: "",
    amount: "",
    category: "",
    date: dateStr,
    hour,
    minute,
    ampm,
    notes: "",
    type: "expense",
    showInWeeklyBudget: true,
  };
}

export default function AnalyticsPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthlyBudget | null>(null);
  const [yearlyData, setYearlyData] = useState<YearlyMonthData[]>([]);
  const [weeks, setWeeks] = useState<Week[]>([]);

  const [view, setView] = useState<View>("summary");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState<ExpenseForm>(getInitialForm());
  const [savingTxn, setSavingTxn] = useState(false);

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    if (showModal) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [showModal]);

  async function loadData() {
    try {
      setLoading(true);
      const [expensesResponse, budgetResponse, yearlyResponse, incomesResponse] =
        await Promise.all([
          fetch("/api/expenses"),
          fetch(
            `/api/monthly-budget?year=${selectedYear}&month=${selectedMonth}`
          ),
          fetch(`/api/yearly-data?year=${selectedYear}`),
          fetch("/api/income"),
        ]);
      const expensesData = await expensesResponse.json();
      const budgetData = await budgetResponse.json();
      const incomesData = incomesResponse.ok
        ? await incomesResponse.json()
        : [];

      let yearlyMonthData = [];
      try {
        yearlyMonthData = await yearlyResponse.json();
      } catch (e) {
        console.error(e);
      }

      setExpenses(expensesData);
      setIncomes(incomesData);
      setMonthlyData(budgetData);
      setYearlyData(Array.isArray(yearlyMonthData) ? yearlyMonthData : []);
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: monthlyData.year,
          month: monthlyData.month,
          salary: 0,
          weeks,
        }),
      });
      if (!response.ok) throw new Error("Failed to save data");
      const data = await response.json();
      setMonthlyData(data);
      setWeeks(data.weeks || []);
      await loadData();
    } catch (error) {
      console.error(error);
      alert("Failed to save");
    } finally {
      setSaving(false);
    }
  }

  const monthlyIncomes = useMemo(() => {
    return incomes.filter((income) => {
      const date = new Date(income.date);
      return (
        date.getFullYear() === selectedYear &&
        date.getMonth() + 1 === selectedMonth
      );
    });
  }, [incomes, selectedYear, selectedMonth]);
  const monthlyIncomeTotal = monthlyIncomes.reduce(
    (sum, income) => sum + income.amount,
    0
  );

  const monthlyExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const date = new Date(expense.date);
      return (
        date.getFullYear() === selectedYear &&
        date.getMonth() + 1 === selectedMonth
      );
    });
  }, [expenses, selectedYear, selectedMonth]);
  const monthlySpent = monthlyExpenses.reduce(
    (sum, expense) => sum + expense.amount,
    0
  );
  const monthlySavings = monthlyIncomeTotal - monthlySpent;

  const excludedExpenses = monthlyExpenses.filter(
    (e) => e.showInWeeklyBudget === false
  );

  function getWeekSpent(week: Week) {
    const start = new Date(week.startDate);
    const end = new Date(week.endDate);
    end.setHours(23, 59, 59, 999);
    return expenses
      .filter((expense) => {
        if (expense.showInWeeklyBudget === false) return false;
        const date = new Date(expense.date);
        return date >= start && date <= end;
      })
      .reduce((sum, expense) => sum + expense.amount, 0);
  }

  function getDaySpent(date: Date) {
    return expenses
      .filter((expense) => {
        if (expense.showInWeeklyBudget === false) return false;
        const expenseDate = new Date(expense.date);
        return (
          expenseDate.getFullYear() === date.getFullYear() &&
          expenseDate.getMonth() === date.getMonth() &&
          expenseDate.getDate() === date.getDate()
        );
      })
      .reduce((sum, expense) => sum + expense.amount, 0);
  }

  function getDayIncome(date: Date) {
    return incomes
      .filter((income) => {
        const incomeDate = new Date(income.date);
        return (
          incomeDate.getFullYear() === date.getFullYear() &&
          incomeDate.getMonth() === date.getMonth() &&
          incomeDate.getDate() === date.getDate()
        );
      })
      .reduce((sum, income) => sum + income.amount, 0);
  }

  function getDayExcluded(date: Date) {
    return expenses
      .filter((expense) => {
        if (expense.showInWeeklyBudget !== false) return false;
        const expenseDate = new Date(expense.date);
        return (
          expenseDate.getFullYear() === date.getFullYear() &&
          expenseDate.getMonth() === date.getMonth() &&
          expenseDate.getDate() === date.getDate()
        );
      })
      .reduce((sum, expense) => sum + expense.amount, 0);
  }

  function getMobileAmountClass(amount: number) {
    if (amount >= 100000) return "break-all text-[8px]";
    if (amount >= 10000) return "text-[8.5px]";
    if (amount >= 1000) return "text-[9.5px]";
    return "text-[10px]";
  }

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

  function updateWeekBudget(index: number, value: string) {
    setWeeks((current) =>
      current.map((week, i) =>
        i === index ? { ...week, budget: Number(value) || 0 } : week
      )
    );
  }

  function handleDayClick(date: Date) {
    setForm(getInitialForm(date));
    setShowModal(true);
  }

  function closeModal() {
    if (savingTxn) return;
    setShowModal(false);
  }

  async function handleTransactionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (
      !form.title.trim() ||
      !form.amount ||
      Number(form.amount) <= 0 ||
      !form.category ||
      !form.date
    ) {
      alert("Please fill in all required fields correctly.");
      return;
    }

    try {
      setSavingTxn(true);
      let h24 = parseInt(form.hour);
      if (form.ampm === "PM" && h24 !== 12) h24 += 12;
      if (form.ampm === "AM" && h24 === 12) h24 = 0;
      const hourStr = String(h24).padStart(2, "0");
      const combinedDateTime = new Date(
        `${form.date}T${hourStr}:${form.minute}:00`
      );

      const endpoint = form.type === "income" ? "/api/income" : "/api/expenses";
      const payload =
        form.type === "income"
          ? {
              title: form.title.trim(),
              amount: Number(form.amount),
              source: form.category,
              description: form.notes.trim(),
              date: combinedDateTime.toISOString(),
            }
          : {
              title: form.title.trim(),
              amount: Number(form.amount),
              category: form.category,
              description: form.notes.trim(),
              date: combinedDateTime.toISOString(),
              showInWeeklyBudget: form.showInWeeklyBudget,
            };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json();
        alert(data.error || "Something went wrong");
        return;
      }

      closeModal();
      await loadData();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setSavingTxn(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-[75vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
          <p className="text-sm font-bold">Loading your analytics...</p>
        </div>
      </div>
    );
  }

  if (!monthlyData) {
    return (
      <div className="flex h-[75vh] items-center justify-center p-4">
        <p className="text-center font-bold text-slate-500">
          Failed to load monthly data.
        </p>
      </div>
    );
  }

  const monthName = new Date(
    monthlyData.year,
    monthlyData.month - 1
  ).toLocaleDateString("en-IN", { month: "long" });
  const calendarDays = getCalendarDays();
  const yearsList = Array.from(
    { length: 7 },
    (_, i) => new Date().getFullYear() - 3 + i
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-24 sm:space-y-8 sm:p-6 sm:pb-10 md:p-8">
      {/* HEADER ROW */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {view === "yearly"
              ? `${selectedYear} Overview`
              : `${monthName} ${selectedYear}`}
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Analyze your spending patterns, track budgets, and manage your
            savings.
          </p>
        </div>

        {/* CONTROLS */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-900/5 sm:flex-none">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="cursor-pointer appearance-none rounded-lg bg-transparent px-3 py-1.5 text-sm font-bold text-slate-700 outline-none hover:text-indigo-600"
            >
              {yearsList.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            {view !== "yearly" && (
              <>
                <div className="h-4 w-px bg-slate-200" />
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="cursor-pointer appearance-none rounded-lg bg-transparent px-3 py-1.5 text-sm font-bold text-slate-700 outline-none hover:text-indigo-600"
                >
                  {Array.from({ length: 12 }).map((_, i) => (
                    <option key={i + 1} value={i + 1}>
                      {new Date(0, i).toLocaleDateString("en-IN", {
                        month: "short",
                      })}
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
          <button
            onClick={saveData}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-500/20 transition-all hover:from-indigo-500 hover:to-violet-500 active:scale-95 disabled:pointer-events-none disabled:opacity-50 sm:w-auto"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>

      {/* VIEW SEGMENTED CONTROL */}
      <div className="flex w-full overflow-hidden rounded-2xl bg-slate-200/70 p-1.5 md:w-fit">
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
              className={`flex flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all duration-200 sm:px-6 md:flex-none ${
                isActive
                  ? "bg-white text-indigo-600 shadow-sm ring-1 ring-slate-900/5"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Icon
                size={16}
                className={isActive ? "text-indigo-500" : "text-slate-400"}
              />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ================= SUMMARY VIEW ================= */}
      {view === "summary" && (
        <div className="space-y-6 sm:space-y-8">
          {/* 3 Debit-Card Hero Summary Cards */}
          <div className="grid gap-5 md:grid-cols-3">
            <AnalyticsHeroCard
              title="Total Income"
              value={monthlyIncomeTotal}
              icon={<Wallet size={19} strokeWidth={2.5} />}
              variant="blue"
            />
            <AnalyticsHeroCard
              title="Total Spent"
              value={monthlySpent}
              icon={<TrendingDown size={19} strokeWidth={2.5} />}
              variant="rose"
            />
            <AnalyticsHeroCard
              title="Remaining Savings"
              value={monthlySavings}
              icon={<PiggyBank size={19} strokeWidth={2.5} />}
              variant={monthlySavings >= 0 ? "emerald" : "rose"}
              signed
            />
          </div>

          {/* Midnight Fintech Visuals: Spending Trend + Category Donut + Smart Insight */}
          <AnalyticsInsightsVisuals
            expenses={monthlyExpenses}
            monthlyIncomeTotal={monthlyIncomeTotal}
            monthlySpent={monthlySpent}
            monthlySavings={monthlySavings}
            weeklyPoints={weeks.map((week, idx) => ({
              label: `Week ${idx + 1}`,
              spent: getWeekSpent(week),
            }))}
            monthLabel={`${monthName} ${selectedYear}`}
          />

          {/* Weekly Budgets Card */}
          <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
            <div className="border-b border-slate-100 bg-slate-50/50 p-5 sm:px-8 sm:py-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                  <Target size={19} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    Weekly Budgets
                  </h2>
                  <p className="text-xs font-medium text-slate-500 sm:text-sm">
                    Manage your spending limits week by week.
                  </p>
                </div>
              </div>
            </div>

            {/* Total Monthly Budget Limit Hero Banner (image_e08a21 style) */}
            {(() => {
              const totalBudgetLimit = weeks.reduce(
                (s, w) => s + (Number(w.budget) || 0),
                0
              );
              const totalWeeklySpent = weeks.reduce(
                (s, w) => s + getWeekSpent(w),
                0
              );
              const totalRemaining = totalBudgetLimit - totalWeeklySpent;
              const pct =
                totalBudgetLimit > 0
                  ? Math.round((totalWeeklySpent / totalBudgetLimit) * 100)
                  : 0;
              return totalBudgetLimit > 0 ? (
                <div className="p-5 pb-2 sm:px-8 sm:pt-6">
                  <div
                    data-debit-card="true"
                    className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#172542] via-[#201E46] to-[#341948] p-5 text-white shadow-lg ring-1 ring-violet-400/25"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-300/80">
                          Total Monthly Budget Limit
                        </p>
                        <p className="mt-1 text-2xl font-black tracking-tight tabular-nums sm:text-3xl">
                          ₹{totalBudgetLimit.toLocaleString("en-IN")}
                        </p>
                      </div>
                      <span
                        className={`rounded-xl px-3 py-1.5 text-xs font-extrabold ring-1 tabular-nums ${
                          totalRemaining >= 0
                            ? "bg-amber-500/20 text-amber-300 ring-amber-400/35"
                            : "bg-rose-500/20 text-rose-300 ring-rose-400/35"
                        }`}
                      >
                        {totalRemaining >= 0
                          ? `₹${totalRemaining.toLocaleString("en-IN")} Remaining`
                          : `₹${Math.abs(totalRemaining).toLocaleString("en-IN")} Over`}
                      </span>
                    </div>
                    <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        style={{ width: `${Math.min(pct, 100)}%` }}
                        className={`h-full rounded-full transition-all duration-500 ${
                          pct > 100
                            ? "bg-gradient-to-r from-rose-500 to-red-500"
                            : "bg-gradient-to-r from-violet-500 via-pink-500 to-amber-400"
                        }`}
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between text-xs font-semibold text-slate-300 tabular-nums">
                      <span>
                        ₹{totalWeeklySpent.toLocaleString("en-IN")} spent of ₹
                        {totalBudgetLimit.toLocaleString("en-IN")}
                      </span>
                      <span className="font-extrabold text-amber-300">{pct}%</span>
                    </div>
                  </div>
                </div>
              ) : null;
            })()}

            <div className="divide-y divide-slate-100">
              {weeks.map((week, index) => {
                const spent = getWeekSpent(week);
                const balance = week.budget - spent;
                const isOver = balance < 0;
                const percentSpent =
                  week.budget > 0 ? (spent / week.budget) * 100 : 0;
                const isNearLimit = !isOver && percentSpent >= 80;
                const barWidth = Math.min(percentSpent, 100);

                return (
                  <div
                    key={week.id}
                    className={`p-5 transition sm:p-6 sm:px-8 ${
                      isNearLimit
                        ? "bg-amber-50/50 ring-1 ring-inset ring-amber-400/35"
                        : "hover:bg-slate-50/50"
                    }`}
                  >
                    <div className="grid gap-5 md:grid-cols-12 md:items-center md:gap-6">
                      <div className="md:col-span-3">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-indigo-50 text-xs font-extrabold text-indigo-600">
                            {week.weekNumber}
                          </span>
                          <p className="font-extrabold text-slate-900">
                            Week {week.weekNumber}
                          </p>
                        </div>
                        <p className="mt-1.5 text-xs font-medium text-slate-500">
                          {new Date(week.startDate).toLocaleDateString(
                            "en-IN",
                            { day: "numeric", month: "short" }
                          )}{" "}
                          –{" "}
                          {new Date(week.endDate).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                          })}
                        </p>
                      </div>

                      <div className="md:col-span-4">
                        <div className="mb-1.5 flex items-end justify-between">
                          <span className="text-xs font-bold text-slate-500">
                            Usage
                          </span>
                          <span
                            className={`text-xs font-extrabold tabular-nums ${
                              isOver ? "text-rose-600" : "text-slate-700"
                            }`}
                          >
                            {percentSpent.toFixed(0)}%
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isOver ? "bg-rose-500" : "bg-indigo-500"
                            }`}
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:col-span-5">
                        <div>
                          <label className="mb-1 block text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                            Budget
                          </label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                              ₹
                            </span>
                            <input
                              type="number"
                              min="0"
                              value={week.budget}
                              onChange={(e) =>
                                updateWeekBudget(index, e.target.value)
                              }
                              className="w-full rounded-xl bg-slate-50 py-2 pl-7 pr-2.5 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 sm:mb-1">
                            Spent
                          </p>
                          <p className="text-sm font-extrabold text-slate-900 tabular-nums sm:py-2">
                            ₹ {spent.toLocaleString("en-IN")}
                          </p>
                        </div>
                        <div className="flex items-center justify-between sm:block">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 sm:mb-1">
                            Balance
                          </p>
                          <div
                            className={`flex items-center gap-1.5 text-sm font-extrabold tabular-nums sm:py-2 ${
                              isOver ? "text-rose-600" : "text-emerald-600"
                            }`}
                          >
                            {isOver ? (
                              <AlertCircle size={14} />
                            ) : (
                              <CheckCircle2 size={14} />
                            )}
                            ₹ {Math.abs(balance).toLocaleString("en-IN")}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {excludedExpenses.length > 0 && (
            <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
              <div className="border-b border-slate-100 bg-amber-50/50 p-5 sm:px-8 sm:py-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
                    <Info size={19} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold text-slate-900">
                      Excluded Expenses
                    </h2>
                    <p className="text-xs font-medium text-slate-500 sm:text-sm">
                      These {excludedExpenses.length} items were removed from
                      your weekly budget tracking.
                    </p>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {excludedExpenses.map((expense) => {
                  const CategoryIcon = CATEGORY_ICONS[expense.category] || Tag;
                  return (
                    <div
                      key={expense._id}
                      className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-slate-50/80 sm:flex-row sm:items-center sm:px-8 sm:py-5"
                    >
                      <div className="flex items-start gap-4 sm:items-center">
                        <div data-debit-card="true" className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${CATEGORY_TILE_STYLES[expense.category] || CATEGORY_TILE_STYLES.Other}`}>
                          <CategoryIcon size={16} strokeWidth={2.5} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {expense.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">
                              {expense.category}
                            </span>
                            <span className="flex items-center gap-1">
                              <CalendarDays className="h-3 w-3" />
                              {new Date(expense.date).toLocaleDateString(
                                "en-IN",
                                {
                                  month: "short",
                                  day: "numeric",
                                  year: "numeric",
                                }
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-base font-extrabold text-slate-900 tabular-nums">
                          ₹ {Number(expense.amount).toLocaleString("en-IN")}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ================= CALENDAR VIEW ================= */}
      {view === "calendar" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-end gap-3 px-1 text-[11px] font-bold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Income
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Spent
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Excluded
            </span>
          </div>
          <div className="-mx-1 overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5 sm:mx-0 sm:rounded-3xl">
            <div className="w-full">
              <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                  <div
                    key={day}
                    className="py-3 text-center text-[10px] font-extrabold uppercase tracking-wider text-slate-500 sm:py-3.5 sm:text-xs"
                  >
                    <span className="hidden sm:inline">{day}</span>
                    <span className="sm:hidden">{day.charAt(0)}</span>
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-px bg-slate-100">
                {calendarDays.map((date, index) => {
                  const isCurrentMonth =
                    date.getMonth() === monthlyData.month - 1 &&
                    date.getFullYear() === monthlyData.year;
                  const isToday =
                    new Date().toDateString() === date.toDateString();
                  const income = getDayIncome(date);
                  const hasIncome = income > 0;
                  const spent = getDaySpent(date);
                  const hasSpent = spent > 0;
                  const excluded = getDayExcluded(date);
                  const hasExcluded = excluded > 0;

                  return (
                    <div
                      key={index}
                      onClick={() => handleDayClick(date)}
                      className={`min-h-[82px] min-w-0 cursor-pointer bg-white px-0.5 py-1.5 transition hover:bg-indigo-50 sm:min-h-[132px] sm:p-3 ${
                        !isCurrentMonth ? "opacity-40" : ""
                      }`}
                    >
                      <div className="flex flex-col items-center sm:flex-row sm:justify-between">
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-lg text-[11px] font-extrabold sm:h-7 sm:w-7 sm:rounded-xl sm:text-sm ${
                            isToday
                              ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/30"
                              : "text-slate-700"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        <Plus
                          size={14}
                          className="hidden text-indigo-400 opacity-0 transition-opacity hover:opacity-100 sm:block"
                        />
                      </div>
                      {isCurrentMonth && (hasIncome || hasSpent || hasExcluded) && (
                        <div className="mt-1.5 w-full space-y-1 sm:mt-2 sm:space-y-1.5">
                          {hasIncome && (
                            <div
                              title={`Income: ₹${income.toLocaleString("en-IN")}`}
                              className="w-full rounded-md border border-emerald-100 bg-emerald-50 px-0.5 py-1 text-center sm:rounded-lg sm:px-2 sm:py-1.5 sm:text-left"
                            >
                              <p className="hidden text-[9px] font-extrabold uppercase tracking-wider text-emerald-600 sm:block">
                                Income
                              </p>
                              <p
                                className={`font-extrabold leading-tight tracking-tighter text-emerald-700 tabular-nums sm:text-xs sm:tracking-normal ${getMobileAmountClass(
                                  income
                                )}`}
                              >
                                <span className="sm:hidden">
                                  +₹{Math.round(income).toLocaleString("en-IN")}
                                </span>
                                <span className="hidden sm:inline">
                                  +₹{income.toLocaleString("en-IN")}
                                </span>
                              </p>
                            </div>
                          )}
                          {hasSpent && (
                            <div
                              title={`Spent: ₹${spent.toLocaleString("en-IN")}`}
                              className="w-full rounded-md border border-rose-100 bg-rose-50 px-0.5 py-1 text-center sm:rounded-lg sm:px-2 sm:py-1.5 sm:text-left"
                            >
                              <p className="hidden text-[9px] font-extrabold uppercase tracking-wider text-rose-500 sm:block">
                                Spent
                              </p>
                              <p
                                className={`font-extrabold leading-tight tracking-tighter text-rose-700 tabular-nums sm:text-xs sm:tracking-normal ${getMobileAmountClass(
                                  spent
                                )}`}
                              >
                                <span className="sm:hidden">
                                  ₹{Math.round(spent).toLocaleString("en-IN")}
                                </span>
                                <span className="hidden sm:inline">
                                  ₹{spent.toLocaleString("en-IN")}
                                </span>
                              </p>
                            </div>
                          )}
                          {hasExcluded && (
                            <div
                              title={`Excluded: ₹${excluded.toLocaleString("en-IN")}`}
                              className="w-full rounded-md border border-amber-200/70 bg-amber-50 px-0.5 py-1 text-center sm:rounded-lg sm:px-2 sm:py-1.5 sm:text-left"
                            >
                              <p className="hidden text-[9px] font-extrabold uppercase tracking-wider text-amber-600 sm:block">
                                Excluded
                              </p>
                              <p
                                className={`font-extrabold leading-tight tracking-tighter text-amber-700 tabular-nums sm:text-xs sm:tracking-normal ${getMobileAmountClass(
                                  excluded
                                )}`}
                              >
                                <span className="sm:hidden">
                                  ₹{Math.round(excluded).toLocaleString("en-IN")}
                                </span>
                                <span className="hidden sm:inline">
                                  ₹{excluded.toLocaleString("en-IN")}
                                </span>
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <button
            onClick={() => handleDayClick(new Date())}
            className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-600/35 ring-2 ring-violet-400/40 transition-transform active:scale-95 md:hidden"
            aria-label="Add Transaction"
          >
            <Plus size={24} strokeWidth={2.5} />
          </button>
        </div>
      )}

      {/* ================= YEARLY VIEW ================= */}
      {view === "yearly" && (
        <div>
          {Array.isArray(yearlyData) && yearlyData.length > 0 ? (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {yearlyData.map((data) => {
                const monthNameString = new Date(
                  0,
                  data.month - 1
                ).toLocaleDateString("en-IN", { month: "long" });
                const isPositive = data.saved >= 0;
                const percentSpent =
                  data.salary > 0
                    ? (data.spent / data.salary) * 100
                    : data.spent > 0
                    ? 100
                    : 0;
                const barWidth = Math.min(percentSpent, 100);

                return (
                  <div
                    key={data.month}
                    className="group relative overflow-hidden rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-900/5 transition-all hover:-translate-y-1 hover:shadow-lg"
                  >
                    <div
                      className={`absolute inset-x-0 top-0 h-1 ${
                        isPositive
                          ? "bg-gradient-to-r from-emerald-500 to-teal-400"
                          : "bg-gradient-to-r from-rose-500 to-orange-400"
                      }`}
                    />
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-extrabold text-slate-900">
                        {monthNameString}
                      </h3>
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                          isPositive
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-rose-50 text-rose-600"
                        }`}
                      >
                        {isPositive ? (
                          <PiggyBank size={17} />
                        ) : (
                          <TrendingDown size={17} />
                        )}
                      </div>
                    </div>
                    <div className="mb-5">
                      <div className="mb-1.5 flex justify-between text-xs font-bold">
                        <span className="text-slate-500">Usage</span>
                        <span
                          className={`tabular-nums ${
                            isPositive ? "text-slate-700" : "text-rose-600"
                          }`}
                        >
                          {percentSpent.toFixed(0)}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${
                            isPositive ? "bg-indigo-500" : "bg-rose-500"
                          }`}
                          style={{ width: `${barWidth}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2.5 text-sm">
                      <div className="flex justify-between border-b border-slate-100 pb-2.5">
                        <span className="font-semibold text-slate-500">
                          Income
                        </span>
                        <span className="font-extrabold text-slate-900 tabular-nums">
                          ₹ {data.salary.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between border-b border-slate-100 pb-2.5">
                        <span className="font-semibold text-slate-500">
                          Spent
                        </span>
                        <span className="font-extrabold text-rose-600 tabular-nums">
                          ₹ {data.spent.toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="flex justify-between pt-0.5">
                        <span className="font-semibold text-slate-500">
                          Saved
                        </span>
                        <span
                          className={`text-base font-black tabular-nums ${
                            isPositive ? "text-emerald-600" : "text-rose-600"
                          }`}
                        >
                          {isPositive ? "+" : "-"}₹{" "}
                          {Math.abs(data.saved).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="flex h-64 flex-col items-center justify-center rounded-3xl bg-white p-4 text-center shadow-sm ring-1 ring-slate-900/5">
              <CalendarDays className="mb-4 text-slate-300" size={48} />
              <p className="text-base font-bold text-slate-900">
                No yearly data available.
              </p>
            </div>
          )}
        </div>
      )}

      {/* ADD TRANSACTION MODAL */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 backdrop-blur-sm transition-opacity sm:items-center sm:p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div
            className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-[2rem] bg-white shadow-2xl ring-1 ring-slate-900/5 sm:max-h-[85vh] sm:rounded-3xl"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div
              data-debit-card="true"
              className="relative shrink-0 overflow-hidden bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900 px-6 py-5 text-white sm:px-8"
            >
              <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-400/25 blur-2xl" />
              <div className="relative flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 text-indigo-200 ring-1 ring-white/20 backdrop-blur-md">
                    <ReceiptText size={19} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-lg font-extrabold tracking-tight text-white">
                      Add Transaction
                    </h2>
                    <p className="text-xs font-medium text-white/65">
                      Record an expense or income for this date
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  disabled={savingTxn}
                  className="rounded-xl bg-white/10 p-2 text-white/80 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain px-6 py-6 sm:p-8 [&::-webkit-scrollbar]:hidden">
              <form onSubmit={handleTransactionSubmit} className="space-y-5">
                {/* Mobile Drag Handle */}
                <div className="mx-auto -mt-2 mb-1 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />

                {/* Expense / Income Segmented Switch */}
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: "expense" })}
                    className={`min-h-[44px] rounded-xl text-sm font-extrabold transition-all ${
                      form.type === "expense"
                        ? "bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md shadow-rose-500/25"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: "income" })}
                    className={`min-h-[44px] rounded-xl text-sm font-extrabold transition-all ${
                      form.type === "income"
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-500/25"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    Income
                  </button>
                </div>

                {/* Hero Centered Amount Card */}
                <div
                  className={`rounded-2xl p-4 text-center ring-1 ring-inset transition-colors sm:p-5 ${
                    form.type === "income"
                      ? "bg-emerald-50/70 ring-emerald-200/80"
                      : "bg-rose-50/70 ring-rose-200/80"
                  }`}
                >
                  <label className="block text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-500">
                    {form.type === "income" ? "Amount Received" : "Amount Spent"}
                  </label>
                  <div className="mt-2 flex items-center justify-center gap-1.5">
                    <span
                      className={`text-3xl font-black sm:text-4xl ${
                        form.type === "income"
                          ? "text-emerald-600"
                          : "text-rose-600"
                      }`}
                    >
                      ₹
                    </span>
                    <input
                      type="number"
                      inputMode="decimal"
                      required
                      min="0"
                      step="0.01"
                      value={form.amount}
                      onChange={(e) =>
                        setForm({ ...form, amount: e.target.value })
                      }
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      placeholder="0.00"
                      className="w-44 bg-transparent text-center text-3xl font-black tracking-tight text-slate-900 outline-none tabular-nums placeholder:text-slate-300 sm:w-52 sm:text-4xl [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </div>
                </div>

                {/* Title */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    What was this for?
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={form.title}
                    onChange={(e) =>
                      setForm({ ...form, title: e.target.value })
                    }
                    placeholder={
                      form.type === "income"
                        ? "e.g. Monthly Salary, Freelance Project"
                        : "e.g. Lunch with friends, Metro pass"
                    }
                    className="min-h-[48px] w-full rounded-2xl bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:font-medium placeholder:text-slate-400 sm:text-sm"
                  />
                </div>

                {/* 1-Tap Category Chips (Expense) or Source Input + Quick Chips (Income) */}
                <div>
                  <label className="mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    {form.type === "income" ? "Income Source" : "Category"}
                  </label>
                  {form.type === "income" ? (
                    <div className="space-y-2.5">
                      <input
                        type="text"
                        required
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value })
                        }
                        placeholder="e.g. Salary, Client, Bonus"
                        className="min-h-[48px] w-full rounded-2xl bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-emerald-500 placeholder:font-medium placeholder:text-slate-400 sm:text-sm"
                      />
                      <div className="flex flex-wrap gap-2">
                        {["Salary", "Freelance", "Bonus", "Dividend", "Gift", "Other"].map(
                          (src) => {
                            const active = form.category === src;
                            return (
                              <button
                                key={src}
                                type="button"
                                onClick={() => setForm({ ...form, category: src })}
                                className={`min-h-[36px] rounded-xl px-3.5 text-xs font-bold transition-all active:scale-95 ${
                                  active
                                    ? "bg-emerald-600 text-white shadow-sm"
                                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                                }`}
                              >
                                {src}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2 xs:grid-cols-3 sm:grid-cols-3">
                      {CATEGORIES.map((cat) => {
                        const CatIcon = CATEGORY_ICONS[cat] || Tag;
                        const selected = form.category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setForm({ ...form, category: cat })}
                            className={`flex min-h-[44px] items-center gap-2 rounded-2xl px-3 py-2 text-left text-xs font-extrabold transition-all active:scale-95 ${
                              selected
                                ? "bg-indigo-600 text-white shadow-md shadow-indigo-500/25 ring-1 ring-indigo-500"
                                : "bg-slate-50 text-slate-700 ring-1 ring-inset ring-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <CatIcon
                              size={15}
                              strokeWidth={2.5}
                              className={selected ? "text-white" : "text-slate-400"}
                            />
                            <span className="truncate">{cat}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Date & Time */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Date &amp; Time
                  </label>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="relative min-w-0">
                      <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="date"
                        required
                        value={form.date}
                        onChange={(e) =>
                          setForm({ ...form, date: e.target.value })
                        }
                        className="min-h-[48px] w-full cursor-pointer rounded-2xl bg-slate-50 py-3 pl-11 pr-4 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500 sm:text-sm [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:top-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
                      />
                    </div>
                    <div className="min-w-0">
                      <CustomTimePicker
                        hour={form.hour}
                        minute={form.minute}
                        ampm={form.ampm}
                        onChange={(h, m, a) =>
                          setForm({ ...form, hour: h, minute: m, ampm: a })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    Description{" "}
                    <span className="font-semibold lowercase tracking-normal text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <textarea
                    value={form.notes}
                    onChange={(e) =>
                      setForm({ ...form, notes: e.target.value })
                    }
                    placeholder="Add notes, merchant, or split details..."
                    rows={2}
                    className="w-full resize-none rounded-2xl bg-slate-50 px-4 py-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:font-medium placeholder:text-slate-400 sm:text-sm"
                  />
                </div>

                {/* Weekly Budget Toggle */}
                {form.type === "expense" && (
                  <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200">
                    <div>
                      <span className="block text-sm font-extrabold text-slate-900">
                        Include in Weekly Budget
                      </span>
                      <span className="mt-0.5 block text-xs font-medium leading-tight text-slate-500">
                        Count this expense toward your weekly spending limit.
                      </span>
                    </div>
                    <label className="relative inline-flex shrink-0 cursor-pointer items-center">
                      <input
                        type="checkbox"
                        className="peer sr-only"
                        checked={form.showInWeeklyBudget}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            showInWeeklyBudget: e.target.checked,
                          })
                        }
                      />
                      <div className="h-7 w-12 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-6 after:w-6 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300" />
                    </label>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={savingTxn}
                    className={`min-h-[50px] w-full rounded-2xl px-6 text-sm font-extrabold text-white shadow-lg transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-auto ${
                      form.type === "income"
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 shadow-emerald-500/25 hover:from-emerald-500 hover:to-teal-500"
                        : "bg-gradient-to-r from-indigo-600 to-violet-600 shadow-indigo-500/25 hover:from-indigo-500 hover:to-violet-500"
                    }`}
                  >
                    {savingTxn ? "Saving..." : "Save Record"}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={savingTxn}
                    className="min-h-[50px] w-full rounded-2xl bg-slate-100 px-6 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:w-auto"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AnalyticsHeroCard({
  title,
  value,
  icon,
  variant,
  signed = false,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  variant: "blue" | "emerald" | "rose";
  signed?: boolean;
}) {
  const styles =
    variant === "blue"
      ? {
          gradient:
            "bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-950 ring-blue-400/25",
          orb: "bg-blue-400/25",
          iconWrap: "bg-blue-400/15 text-blue-300 ring-blue-300/30",
          valueColor: "text-blue-200",
        }
      : variant === "emerald"
      ? {
          gradient:
            "bg-gradient-to-br from-[#1D1E42] via-[#152D40] to-[#11434A] ring-emerald-400/25",
          orb: "bg-emerald-400/25",
          iconWrap: "bg-emerald-400/15 text-emerald-300 ring-emerald-300/30",
          valueColor: "text-emerald-300",
        }
      : {
          gradient:
            "bg-gradient-to-br from-slate-950 via-rose-950 to-red-950 ring-rose-400/25",
          orb: "bg-rose-400/25",
          iconWrap: "bg-rose-400/15 text-rose-300 ring-rose-300/30",
          valueColor: "text-rose-300",
        };

  return (
    <div
      data-debit-card="true"
      className={`group relative overflow-hidden rounded-[24px] p-6 text-white shadow-xl ring-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${styles.gradient}`}
    >
      <div
        className={`pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl ${styles.orb}`}
      />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0.02)_42%,rgba(255,255,255,0)_60%)]" />
      <div className="relative flex flex-col justify-between gap-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/75">
            {title}
          </p>
          <div
            className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 backdrop-blur-md transition-transform group-hover:scale-105 ${styles.iconWrap}`}
          >
            {icon}
          </div>
        </div>
        <div className="flex items-end justify-between gap-3">
          <p
            className={`text-3xl font-black tracking-tight tabular-nums ${styles.valueColor}`}
          >
            {signed && value < 0 ? "-" : ""}₹
            {Math.abs(value).toLocaleString("en-IN")}
          </p>
          <div
            className="flex items-center -space-x-2 opacity-75"
            aria-hidden="true"
          >
            <span className="h-5 w-5 rounded-full bg-white/30 ring-1 ring-white/25" />
            <span className="h-5 w-5 rounded-full bg-white/15 ring-1 ring-white/20" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CustomSelect({
  value,
  onChange,
  options,
  placeholder,
}: {
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder: string;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const SelectedIcon = CATEGORY_ICONS[value] || Tag;

  return (
    <div className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:ring-2 focus:ring-indigo-500"
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <SelectedIcon className="h-4 w-4 shrink-0 text-slate-400" />
          <span
            className={`truncate ${
              value && value !== "All"
                ? "text-slate-900"
                : "font-medium text-slate-400"
            }`}
          >
            {value === "All" ? "All Categories" : value || placeholder}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-2 max-h-60 w-full overflow-y-auto rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5">
            {options.map((opt) => {
              const OptIcon = CATEGORY_ICONS[opt] || Tag;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    onChange(opt);
                    setIsOpen(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-bold transition-colors ${
                    value === opt
                      ? "bg-indigo-50 text-indigo-600"
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  }`}
                >
                  {opt !== "All" && (
                    <OptIcon
                      className={`h-4 w-4 ${
                        value === opt ? "text-indigo-600" : "text-slate-400"
                      }`}
                    />
                  )}
                  {opt === "All" ? "All Categories" : opt}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

function CustomTimePicker({
  hour,
  minute,
  ampm,
  onChange,
}: {
  hour: string;
  minute: string;
  ampm: "AM" | "PM";
  onChange: (h: string, m: string, a: "AM" | "PM") => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const hours = Array.from({ length: 12 }, (_, i) =>
    String(i + 1).padStart(2, "0")
  );
  const minutes = Array.from({ length: 6 }, (_, i) =>
    String(i * 10).padStart(2, "0")
  );
  const ampms = ["AM", "PM"];

  return (
    <div className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex min-h-[48px] w-full items-center justify-between rounded-2xl bg-slate-50 px-3.5 py-3 text-base font-bold text-slate-900 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:ring-2 focus:ring-indigo-500 sm:text-sm"
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <Clock className="h-4 w-4 shrink-0 text-slate-400" />
          <span className="truncate whitespace-nowrap">
            {hour}:{minute} {ampm}
          </span>
        </div>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute bottom-full right-0 z-50 mb-2 flex h-56 w-full gap-1 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-900/5 sm:bottom-auto sm:left-0 sm:right-auto sm:top-full sm:mb-0 sm:mt-2 sm:h-48 sm:w-[240px]">
            <div className="flex-1 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 [&::-webkit-scrollbar]:hidden">
              <div className="sticky top-0 bg-slate-50/90 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur-sm">
                Hour
              </div>
              <div className="pb-2">
                {hours.map((h) => (
                  <button
                    key={`h-${h}`}
                    type="button"
                    onClick={() => onChange(h, minute, ampm)}
                    className={`block w-full py-2 text-center text-sm font-bold transition-colors ${
                      hour === h
                        ? "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-200"
                        : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 [&::-webkit-scrollbar]:hidden">
              <div className="sticky top-0 bg-slate-50/90 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur-sm">
                Min
              </div>
              <div className="pb-2">
                {minutes.map((m) => (
                  <button
                    key={`m-${m}`}
                    type="button"
                    onClick={() => onChange(hour, m, ampm)}
                    className={`block w-full py-2 text-center text-sm font-bold transition-colors ${
                      minute === m
                        ? "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-200"
                        : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 [&::-webkit-scrollbar]:hidden">
              <div className="sticky top-0 bg-slate-50/90 py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 backdrop-blur-sm">
                AM/PM
              </div>
              <div className="flex h-full flex-col justify-center gap-1 px-1 pb-2">
                {ampms.map((a) => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => {
                      onChange(hour, minute, a as "AM" | "PM");
                      setIsOpen(false);
                    }}
                    className={`block w-full rounded-lg py-3 text-center text-sm font-bold transition-colors ${
                      ampm === a
                        ? "bg-indigo-100 text-indigo-700 ring-1 ring-indigo-200"
                        : "text-slate-600 hover:bg-slate-200"
                    }`}
                  >
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
