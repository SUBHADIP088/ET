"use client";

import { useEffect, useMemo, useState } from "react";
import {
  CalendarDays, TrendingDown, PiggyBank, Target, AlertCircle, CheckCircle2,
  Calendar, BarChart3, Wallet, Plus, ReceiptText, X, ChevronDown, Clock, Tag, Info,
  Utensils, Car, ShoppingBag, Receipt, Film, HeartPulse, GraduationCap, Plane, ShoppingCart, ArrowDownToLine, ArrowUpFromLine
} from "lucide-react";

// --- Types ---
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
  "Food", "Transport", "Shopping", "Bills", "Entertainment",
  "Healthcare", "Education", "Travel", "Groceries", "Other",
];

const CATEGORY_ICONS: Record<string, any> = {
  "Food": Utensils,
  "Transport": Car,
  "Shopping": ShoppingBag,
  "Bills": Receipt,
  "Entertainment": Film,
  "Healthcare": HeartPulse,
  "Education": GraduationCap,
  "Travel": Plane,
  "Groceries": ShoppingCart,
  "Other": Tag,
};

type View = "summary" | "calendar" | "yearly";

// Form initializer supporting a specific date
function getInitialForm(passedDate?: Date): ExpenseForm {
  const target = passedDate || new Date();
  
  // Format Date for HTML Input (YYYY-MM-DD)
  const y = target.getFullYear();
  const m = String(target.getMonth() + 1).padStart(2, '0');
  const d = String(target.getDate()).padStart(2, '0');
  const dateStr = `${y}-${m}-${d}`;
  
  let h = new Date().getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  
  const hour = String(h).padStart(2, '0');
  
  // Round down to nearest 10-minute interval
  const roundedMinute = Math.floor(new Date().getMinutes() / 10) * 10;
  const minute = String(roundedMinute).padStart(2, '0');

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

  // View & Date State
  const [view, setView] = useState<View>("summary");
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Modal State for Calendar Add Transaction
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
    // Cleanup function if component unmounts
    return () => {
      document.body.style.overflow = "";
    };
  }, [showModal]);
  async function loadData() {
    try {
      setLoading(true);
      const [expensesResponse, budgetResponse, yearlyResponse, incomesResponse] = await Promise.all([
        fetch("/api/expenses"),
        fetch(`/api/monthly-budget?year=${selectedYear}&month=${selectedMonth}`),
        fetch(`/api/yearly-data?year=${selectedYear}`),
        fetch("/api/income")
      ]);

      const expensesData = await expensesResponse.json();
      const budgetData = await budgetResponse.json();
      const incomesData = incomesResponse.ok ? await incomesResponse.json() : [];
      
      let yearlyMonthData = [];
      try {
        yearlyMonthData = await yearlyResponse.json();
      } catch (e) {
        console.error("Failed to parse yearly data", e);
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

  /* --------------------------------
     MONTHLY CALCULATIONS
  -------------------------------- */
  const monthlyIncomes = useMemo(() => {
    return incomes.filter((income) => {
      const date = new Date(income.date);
      return date.getFullYear() === selectedYear && date.getMonth() + 1 === selectedMonth;
    });
  }, [incomes, selectedYear, selectedMonth]);

  const monthlyIncomeTotal = monthlyIncomes.reduce((sum, income) => sum + income.amount, 0);

  const monthlyExpenses = useMemo(() => {
    return expenses.filter((expense) => {
      const date = new Date(expense.date);
      return date.getFullYear() === selectedYear && date.getMonth() + 1 === selectedMonth;
    });
  }, [expenses, selectedYear, selectedMonth]);

  const monthlySpent = monthlyExpenses.reduce((sum, expense) => sum + expense.amount, 0);
  const monthlySavings = monthlyIncomeTotal - monthlySpent;
  
  // Find excluded expenses for the new UI block
  const excludedExpenses = monthlyExpenses.filter(e => e.showInWeeklyBudget === false);

  /* --------------------------------
     WEEKLY / DAILY SPENDING
  -------------------------------- */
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

  function getWeekBalance(week: Week) {
    return week.budget - getWeekSpent(week);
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

  function updateWeekBudget(index: number, value: string) {
    setWeeks((current) =>
      current.map((week, i) => i === index ? { ...week, budget: Number(value) || 0 } : week)
    );
  }

  // Handle clicking a day on the calendar
  function handleDayClick(date: Date) {
    setForm(getInitialForm(date));
    setShowModal(true);
  }

  // Handle submitting the new transaction from the calendar
  async function handleTransactionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0 || !form.category || !form.date) {
      alert("Please fill in all required fields correctly.");
      return;
    }

    try {
      setSavingTxn(true);
      let h24 = parseInt(form.hour);
      if (form.ampm === "PM" && h24 !== 12) h24 += 12;
      if (form.ampm === "AM" && h24 === 12) h24 = 0;
      
      const hourStr = String(h24).padStart(2, '0');
      const combinedDateTime = new Date(`${form.date}T${hourStr}:${form.minute}:00`);

      const endpoint = form.type === "income" ? "/api/income" : "/api/expenses";
      const payload = form.type === "income" 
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

      setShowModal(false);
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

  const monthName = new Date(monthlyData.year, monthlyData.month - 1).toLocaleDateString("en-IN", { month: "long" });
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
        
        {/* CONTROLS */}
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex flex-1 items-center gap-2 rounded-xl bg-white p-1.5 shadow-sm ring-1 ring-slate-900/5 sm:flex-none">
            <select 
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="cursor-pointer appearance-none bg-transparent px-2 py-1.5 text-sm font-bold text-slate-700 outline-none hover:text-indigo-600 sm:px-3"
            >
              {yearsList.map((y) => <option key={y} value={y}>{y}</option>)}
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

      {/* ================= SUMMARY VIEW ================= */}
      {view === "summary" && (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          
          <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
            <SummaryCard
              title="Total Income"
              value={monthlyIncomeTotal}
              icon={<Wallet size={22} />}
              colorClass="bg-blue-50 text-blue-600 ring-blue-100"
              valueClass="text-blue-600"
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
                      <div className="md:col-span-3">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-600">
                            {week.weekNumber}
                          </span>
                          <p className="font-bold text-slate-900">Week {week.weekNumber}</p>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {formatDate(week.startDate)} – {formatDate(week.endDate)}
                        </p>
                      </div>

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

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 md:col-span-5">
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-slate-400">Budget</label>
                          <div className="relative">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={week.budget}
                              onChange={(e) => updateWeekBudget(index, e.target.value)}
                              className="w-full rounded-lg bg-slate-50 py-2 pl-6 pr-2 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:bg-white focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between sm:block">
                          <p className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-400 sm:mb-1">Spent</p>
                          <p className="py-0 text-sm font-bold text-slate-900 sm:py-2">₹ {spent.toLocaleString("en-IN")}</p>
                        </div>

                        <div className="flex items-center justify-between sm:block">
                          <p className="mb-0 text-xs font-bold uppercase tracking-wider text-slate-400 sm:mb-1">Balance</p>
                          <div className={`flex items-center gap-1.5 py-0 text-sm font-bold sm:py-2 ${isOver ? "text-rose-600" : "text-emerald-600"}`}>
                            {isOver ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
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

          {/* Excluded Expenses Beautiful UI Block */}
          {excludedExpenses.length > 0 && (
            <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5 mt-8 animate-in fade-in slide-in-from-bottom-4">
              <div className="border-b border-slate-100 bg-amber-50/50 p-5 sm:px-8 sm:py-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                    <Info size={20} strokeWidth={2.5} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Excluded Expenses</h2>
                    <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                      These {excludedExpenses.length} items were removed from your weekly budget tracking.
                    </p>
                  </div>
                </div>
              </div>
              <div className="divide-y divide-slate-50">
                {excludedExpenses.map((expense) => {
                  const CategoryIcon = CATEGORY_ICONS[expense.category] || Tag;

                  return (
                    <div key={expense._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-5 transition-colors hover:bg-slate-50/80 sm:p-6 sm:px-8 gap-4">
                      <div className="flex items-start gap-4 sm:items-center">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-200">
                          <CategoryIcon size={16} strokeWidth={2.5} />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900">{expense.title}</p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-slate-600">{expense.category}</span>
                            <span className="flex items-center gap-1">
                              <CalendarDays className="w-3 h-3" />
                              {new Date(expense.date).toLocaleDateString("en-IN", { month: 'short', day: 'numeric', year: 'numeric' })}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="text-left sm:text-right">
                        <p className="text-base font-extrabold text-slate-900">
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

      {/* ================= CALENDAR VIEW (Responsive & Interactive) ================= */}
      {view === "calendar" && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
            <div className="w-full">
              
              {/* Calendar Header */}
              <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/50">
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                  <div key={day} className="py-3 sm:py-4 text-center text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-500">
                    <span className="hidden sm:inline">{day}</span>
                    <span className="sm:hidden">{day.charAt(0)}</span>
                  </div>
                ))}
              </div>

              {/* Calendar Grid */}
              <div className="grid grid-cols-7 gap-px border-t border-slate-100 bg-slate-100">
                {calendarDays.map((date, index) => {
                  const isCurrentMonth = date.getMonth() === monthlyData.month - 1 && date.getFullYear() === monthlyData.year;
                  const isToday = new Date().toDateString() === date.toDateString();
                  const spent = getDaySpent(date);
                  const hasSpent = spent > 0;

                  return (
                    <div
                      key={index}
                      onClick={() => handleDayClick(date)}
                      className={`min-h-[80px] sm:min-h-[140px] bg-white p-1.5 sm:p-3 cursor-pointer transition hover:bg-indigo-50 border border-transparent hover:border-indigo-100 ${!isCurrentMonth ? "opacity-40" : ""}`}
                    >
                      <div className="flex flex-col sm:flex-row items-center sm:justify-between">
                        <span className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full text-[10px] sm:text-sm font-bold ${
                          isToday ? "bg-indigo-600 text-white shadow-md shadow-indigo-200" : "text-slate-700"
                        }`}>
                          {date.getDate()}
                        </span>
                        
                        {/* Desktop quick add icon (shows on hover) */}
                        <Plus size={14} className="hidden sm:block opacity-0 text-indigo-400 transition-opacity hover:opacity-100" />
                      </div>

                      {isCurrentMonth && hasSpent && (
                        <div className="mt-1.5 sm:mt-3 flex justify-center sm:block">
                          <div className="rounded-md bg-rose-50 px-1 py-0.5 sm:px-2 sm:py-1.5 border border-rose-100 text-center sm:text-left truncate">
                            <p className="hidden sm:block text-[9px] font-bold uppercase tracking-wider text-rose-500">Spent</p>
                            <p className="text-[10px] sm:text-xs font-bold text-rose-700 truncate">₹{spent.toLocaleString("en-IN")}</p>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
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
                  <div key={data.month} className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition-all hover:-translate-y-1 hover:shadow-md hover:ring-slate-900/10 sm:p-6">
                    <div className="mb-4 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-slate-900">{monthNameString}</h3>
                      <div className={`flex h-8 w-8 items-center justify-center rounded-full ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                        {isPositive ? <PiggyBank size={16} /> : <TrendingDown size={16} />}
                      </div>
                    </div>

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

                    <div className="space-y-3">
                      <div className="flex justify-between border-b border-slate-50 pb-3">
                        <span className="text-sm font-semibold text-slate-500">Income</span>
                        <span className="text-sm font-bold text-slate-900">₹ {data.salary.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between border-b border-slate-50 pb-3">
                        <span className="text-sm font-semibold text-slate-500">Spent</span>
                        <span className="text-sm font-bold text-rose-600">₹ {data.spent.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex justify-between pt-1">
                        <span className="text-sm font-semibold text-slate-500">Saved</span>
                        <span className={`text-base font-extrabold ${isPositive ? "text-emerald-600" : "text-rose-600"}`}>
                          {isPositive ? "+" : "-"}₹ {Math.abs(data.saved).toLocaleString("en-IN")}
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
            </div>
          )}
        </div>
      )}

      {/* ================= CALENDAR ADD TRANSACTION MODAL ================= */}
      {showModal && (
        <div 
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/20 p-4 backdrop-blur-sm transition-all sm:items-center"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setShowModal(false); }}
        >
          <div 
            className="w-full max-w-lg animate-in slide-in-from-bottom-8 fade-in overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5 sm:slide-in-from-bottom-0 sm:zoom-in-95"
            onMouseDown={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-50 bg-slate-50/50 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                  <ReceiptText size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Add Transaction</h2>
                  <p className="text-xs font-medium text-slate-500">Quickly add a record for this date.</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                disabled={savingTxn}
                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-200/50 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>

            <form onSubmit={handleTransactionSubmit} className="p-6 sm:p-8 space-y-6">
              
              {/* Transaction Type Toggle */}
              <div>
                 <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Transaction Type
                  </label>
                  <div className="flex rounded-xl bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, type: "expense" })}
                      className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                        form.type === "expense" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Expense
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, type: "income" })}
                      className={`flex-1 rounded-lg py-2 text-sm font-bold transition-all ${
                        form.type === "income" ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      Income
                    </button>
                  </div>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    What was this for?
                  </label>
                  <input
                    type="text" required autoFocus
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Lunch with friends"
                    className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400 placeholder:font-medium"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Amount</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">₹</span>
                    <input
                      type="number" required min="0" step="0.01"
                      value={form.amount}
                      onChange={(e) => setForm({ ...form, amount: e.target.value })}
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      placeholder="0.00"
                      className="w-full min-w-0 rounded-xl bg-slate-50 py-3 pl-9 pr-4 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none placeholder:font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    {form.type === "income" ? "Source" : "Category"}
                  </label>
                  {form.type === "income" ? (
                    <input
                      type="text"
                      required
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      placeholder="e.g. Salary, Client"
                      className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400 placeholder:font-medium"
                    />
                  ) : (
                    <CustomSelect
                      value={form.category}
                      onChange={(val: string) => setForm({ ...form, category: val })}
                      options={CATEGORIES}
                      placeholder="Select category"
                    />
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">Date & Time</label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <div className="relative flex-1 min-w-0">
                    <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date" required
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="w-full cursor-pointer rounded-xl bg-slate-50 py-3 pl-10 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:top-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <CustomTimePicker 
                      hour={form.hour} minute={form.minute} ampm={form.ampm} 
                      onChange={(h: string, m: string, a: "AM" | "PM") => setForm({ ...form, hour: h, minute: m, ampm: a })} 
                    />
                  </div>
                </div>
              </div>

              {/* Weekly Budget Toggle (Only for Expenses) */}
              {form.type === "expense" && (
                <div className="flex items-center gap-3">
                  <label className="relative inline-flex cursor-pointer items-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={form.showInWeeklyBudget}
                      onChange={(e) => setForm({ ...form, showInWeeklyBudget: e.target.checked })}
                    />
                    <div className="h-6 w-11 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-5 after:w-5 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-indigo-600 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300"></div>
                  </label>
                  <div>
                    <span className="block text-sm font-bold text-slate-700">Include in Weekly Budget</span>
                    <span className="block text-[11px] text-slate-500">This expense will be counted in your weekly limits.</span>
                  </div>
                </div>
              )}

              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={savingTxn}
                  className="w-full rounded-xl bg-slate-100 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:w-auto sm:py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingTxn}
                  className="w-full rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 active:scale-95 disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:py-2.5"
                >
                  {savingTxn ? "Saving..." : "Save Record"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

// --- Helper UI Components ---
function SummaryCard({ title, value, icon, colorClass, valueClass = "text-slate-900" }: { title: string; value: number; icon: React.ReactNode; colorClass: string; valueClass?: string; }) {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition hover:shadow-md sm:p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-bold text-slate-500 sm:text-sm">{title}</p>
          <p className={`mt-1 text-2xl font-extrabold tracking-tight sm:mt-2 sm:text-3xl ${valueClass}`}>
            ₹ {Math.abs(value).toLocaleString("en-IN")}
          </p>
        </div>
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 sm:h-12 sm:w-12 ${colorClass}`}>
          {icon}
        </div>
      </div>
    </div>
  );
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

function CustomSelect({ value, onChange, options, placeholder }: { value: string; onChange: (val: string) => void; options: string[]; placeholder: string; }) {
  const [isOpen, setIsOpen] = useState(false);
  const SelectedIcon = CATEGORY_ICONS[value] || Tag;

  return (
    <div className="relative w-full min-w-0">
      <button type="button" onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500">
        <div className="flex items-center gap-3 overflow-hidden">
          <SelectedIcon size={16} className="shrink-0 text-slate-400" />
          <span className={`truncate ${value ? "text-slate-900" : "text-slate-400 font-medium"}`}>{value || placeholder}</span>
        </div>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-2 max-h-60 w-full animate-in fade-in zoom-in-95 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
            {options.map((opt) => {
              const OptIcon = CATEGORY_ICONS[opt] || Tag;
              return (
                <button key={opt} type="button" onClick={() => { onChange(opt); setIsOpen(false); }} className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-bold transition-colors ${value === opt ? 'bg-indigo-50 text-indigo-600' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'}`}>
                  {opt !== "All" && <OptIcon size={16} className={value === opt ? 'text-indigo-600' : 'text-slate-400'} />}
                  {opt === "All" ? "All Categories" : opt}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  );
}

function CustomTimePicker({ hour, minute, ampm, onChange }: { hour: string; minute: string; ampm: "AM" | "PM"; onChange: (h: string, m: string, a: "AM" | "PM") => void; }) {
  const [isOpen, setIsOpen] = useState(false);
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  
  // Update: Generate array of 6 items multiplied by 10 (00, 10, 20, 30, 40, 50)
  const minutes = Array.from({ length: 6 }, (_, i) => String(i * 10).padStart(2, '0'));
  
  const ampms = ["AM", "PM"];

  return (
    <div className="relative w-full min-w-0">
      <button type="button" onClick={() => setIsOpen(!isOpen)} className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-3 text-sm font-bold text-slate-900 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500">
        <div className="flex items-center gap-2 overflow-hidden"><Clock size={16} className="shrink-0 text-slate-400" /><span className="truncate whitespace-nowrap">{hour}:{minute} {ampm}</span></div>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 flex h-48 w-[240px] origin-top-right animate-in fade-in zoom-in-95 gap-1 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-900/5 sm:left-0 sm:right-auto sm:origin-top-left">
            <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="pb-2">
                {hours.map(h => <button key={`h-${h}`} type="button" onClick={() => onChange(h, minute, ampm)} className={`block w-full py-2 text-center text-sm font-bold transition-colors ${hour === h ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200' : 'text-slate-600 hover:bg-slate-200'}`}>{h}</button>)}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="pb-2">
                {minutes.map(m => <button key={`m-${m}`} type="button" onClick={() => onChange(hour, m, ampm)} className={`block w-full py-2 text-center text-sm font-bold transition-colors ${minute === m ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200' : 'text-slate-600 hover:bg-slate-200'}`}>{m}</button>)}
              </div>
            </div>
            <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="pb-2 flex flex-col h-full justify-center gap-1 px-1">
                {ampms.map(a => <button key={a} type="button" onClick={() => { onChange(hour, minute, a as "AM"|"PM"); setIsOpen(false); }} className={`block w-full rounded-lg py-3 text-center text-sm font-bold transition-colors ${ampm === a ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200' : 'text-slate-600 hover:bg-slate-200'}`}>{a}</button>)}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}