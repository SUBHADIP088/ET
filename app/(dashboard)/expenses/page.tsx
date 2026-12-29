"use client";

import { useEffect, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  CalendarDays,
  Tag,
  Clock,
  ReceiptText,
  ChevronDown,
  ArrowDownToLine,
  ArrowUpFromLine,
  Wallet,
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

interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  description?: string;
  notes?: string;
  type: "expense" | "income";
  showInWeeklyBudget?: boolean;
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

function getInitialForm(): ExpenseForm {
  const now = new Date();
  const date = now.toLocaleDateString("en-CA");

  let h = now.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;

  const hour = String(h).padStart(2, "0");
  const roundedMinute = Math.floor(now.getMinutes() / 10) * 10;
  const minute = String(roundedMinute).padStart(2, "0");

  return {
    title: "",
    amount: "",
    category: "",
    date,
    hour,
    minute,
    ampm,
    notes: "",
    type: "expense",
    showInWeeklyBudget: true,
  };
}

function groupTransactions(transactions: Expense[]) {
  const grouped: {
    month: string;
    incomeTotal: number;
    expenseTotal: number;
    weeks: {
      week: string;
      incomeTotal: number;
      expenseTotal: number;
      days: {
        day: string;
        incomeTotal: number;
        expenseTotal: number;
        transactions: Expense[];
      }[];
    }[];
  }[] = [];

  transactions.forEach((txn) => {
    const d = new Date(txn.date);
    const monthName = d.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    const dayOfWeek = d.getDay() === 0 ? 6 : d.getDay() - 1;
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - dayOfWeek);
    const weekName = `Week of ${weekStart.toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
    })}`;

    const dayName = d.toLocaleDateString("en-IN", {
      weekday: "long",
      month: "short",
      day: "numeric",
    });

    let monthGroup = grouped.find((m) => m.month === monthName);
    if (!monthGroup) {
      monthGroup = {
        month: monthName,
        incomeTotal: 0,
        expenseTotal: 0,
        weeks: [],
      };
      grouped.push(monthGroup);
    }

    let weekGroup = monthGroup.weeks.find((w) => w.week === weekName);
    if (!weekGroup) {
      weekGroup = { week: weekName, incomeTotal: 0, expenseTotal: 0, days: [] };
      monthGroup.weeks.push(weekGroup);
    }

    let dayGroup = weekGroup.days.find((dy) => dy.day === dayName);
    if (!dayGroup) {
      dayGroup = {
        day: dayName,
        incomeTotal: 0,
        expenseTotal: 0,
        transactions: [],
      };
      weekGroup.days.push(dayGroup);
    }

    const amt = Number(txn.amount) || 0;
    if (txn.type === "income") {
      monthGroup.incomeTotal += amt;
      weekGroup.incomeTotal += amt;
      dayGroup.incomeTotal += amt;
    } else {
      monthGroup.expenseTotal += amt;
      weekGroup.expenseTotal += amt;
      dayGroup.expenseTotal += amt;
    }

    dayGroup.transactions.push(txn);
  });

  return grouped;
}

export default function TransactionsPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalType, setOriginalType] = useState<"expense" | "income" | null>(
    null
  );

  const [form, setForm] = useState<ExpenseForm>(getInitialForm());
  const [saving, setSaving] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [typeFilter, setTypeFilter] = useState<"all" | "expense" | "income">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [thisMonthOnly, setThisMonthOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "high">("newest");

  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [expandedWeeks, setExpandedWeeks] = useState<Record<string, boolean>>({});
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  function toggleMonth(month: string) {
    setExpandedMonths((prev) => ({ ...prev, [month]: !prev[month] }));
  }
  function toggleWeek(weekKey: string) {
    setExpandedWeeks((prev) => ({ ...prev, [weekKey]: !prev[weekKey] }));
  }
  function toggleDay(dayKey: string) {
    setExpandedDays((prev) => ({ ...prev, [dayKey]: !prev[dayKey] }));
  }

  useEffect(() => {
    fetchTransactions();
  }, []);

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

  async function fetchTransactions() {
    try {
      setLoading(true);
      const [expenseRes, incomeRes] = await Promise.all([
        fetch("/api/expenses"),
        fetch("/api/income"),
      ]);

      const expenseData = expenseRes.ok ? await expenseRes.json() : [];
      const incomeData = incomeRes.ok ? await incomeRes.json() : [];

      const combinedData: Expense[] = [
        ...expenseData.map((e: any) => ({ ...e, type: "expense" })),
        ...incomeData.map((i: any) => ({
          ...i,
          category: i.source || "Income",
          type: "income",
        })),
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setExpenses(combinedData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  function openAddModal() {
    setEditingId(null);
    setOriginalType(null);
    setForm(getInitialForm());
    setShowModal(true);
  }

  function openEditModal(expense: Expense) {
    setEditingId(expense._id);
    setOriginalType(expense.type);

    const d = new Date(expense.date);
    const date = d.toLocaleDateString("en-CA");

    let h = d.getHours();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;

    const hour = String(h).padStart(2, "0");
    const roundedMinute = Math.floor(d.getMinutes() / 10) * 10;
    const minute = String(roundedMinute).padStart(2, "0");

    setForm({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category,
      date,
      hour,
      minute,
      ampm: ampm as "AM" | "PM",
      notes: expense.description || expense.notes || "",
      type: expense.type,
      showInWeeklyBudget: expense.showInWeeklyBudget !== false,
    });
    setShowModal(true);
  }

  function closeModal() {
    if (saving) return;
    setShowModal(false);
    setTimeout(() => {
      setEditingId(null);
      setOriginalType(null);
      setForm(getInitialForm());
    }, 300);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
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
      setSaving(true);

      let h24 = parseInt(form.hour);
      if (form.ampm === "PM" && h24 !== 12) h24 += 12;
      if (form.ampm === "AM" && h24 === 12) h24 = 0;

      const hourStr = String(h24).padStart(2, "0");
      const combinedDateTime = new Date(`${form.date}T${hourStr}:${form.minute}:00`);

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

      if (editingId && originalType && originalType !== form.type) {
        const oldEndpoint =
          originalType === "income" ? "/api/income" : "/api/expenses";
        await fetch(`${oldEndpoint}/${editingId}`, { method: "DELETE" });
        const newEndpoint =
          form.type === "income" ? "/api/income" : "/api/expenses";
        await fetch(newEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      } else {
        const endpoint =
          form.type === "income" ? "/api/income" : "/api/expenses";
        const url = editingId ? `${endpoint}/${editingId}` : endpoint;
        const method = editingId ? "PUT" : "POST";
        await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      closeModal();
      await fetchTransactions();
    } catch (error) {
      console.error(error);
      alert("Something went wrong. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string, type: "expense" | "income") {
    const confirmed = window.confirm(
      "Are you sure you want to delete this transaction?"
    );
    if (!confirmed) return;

    try {
      const endpoint = type === "income" ? "/api/income" : "/api/expenses";
      const response = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
      if (!response.ok) return alert("Failed to delete transaction");
      await fetchTransactions();
    } catch (error) {
      console.error(error);
      alert("Something went wrong");
    }
  }

  const filteredExpenses = expenses
    .filter((expense) => {
      if (typeFilter !== "all" && expense.type !== typeFilter) return false;
      if (selectedCategory !== "All" && expense.category !== selectedCategory)
        return false;
      if (thisMonthOnly) {
        const d = new Date(expense.date);
        const now = new Date();
        if (
          d.getMonth() !== now.getMonth() ||
          d.getFullYear() !== now.getFullYear()
        ) {
          return false;
        }
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${expense.title} ${expense.category} ${expense.description || ""} ${expense.notes || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) =>
      sortBy === "high"
        ? (Number(b.amount) || 0) - (Number(a.amount) || 0)
        : new Date(b.date).getTime() - new Date(a.date).getTime()
    );

  const groupedData = groupTransactions(filteredExpenses);

  const totalIncome = filteredExpenses
    .filter((t) => t.type === "income")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const totalSpent = filteredExpenses
    .filter((t) => t.type === "expense")
    .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
  const netFlow = totalIncome - totalSpent;

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 pb-24 sm:space-y-8 sm:p-6 sm:pb-10 md:p-8">
      {/* HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Transactions
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500">
            Track, manage, and review your daily income and spending.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="hidden items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-slate-800 active:scale-95 sm:inline-flex"
        >
          <Plus size={18} strokeWidth={2.5} />
          Add Transaction
        </button>
      </div>

      {/* COMPACT DEBIT-CARD SUMMARY STRIP */}
      <div className="grid gap-4 md:grid-cols-3">
        <div
          data-debit-card="true"
          className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#1D1E42] via-[#152D40] to-[#11434A] p-5 text-white shadow-lg ring-1 ring-emerald-400/25"
        >
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-emerald-400/20 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/70">
                Total Income
              </p>
              <p className="mt-1.5 text-2xl font-black tracking-tight text-emerald-300 tabular-nums">
                +₹{totalIncome.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-400/15 text-emerald-300 ring-1 ring-emerald-300/30">
              <ArrowDownToLine size={18} strokeWidth={2.5} />
            </div>
          </div>
        </div>

        <div
          data-debit-card="true"
          className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#23193E] via-[#311A2E] to-[#451726] p-5 text-white shadow-lg ring-1 ring-rose-400/25"
        >
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-rose-400/20 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/70">
                Total Expenses
              </p>
              <p className="mt-1.5 text-2xl font-black tracking-tight text-rose-300 tabular-nums">
                -₹{totalSpent.toLocaleString("en-IN")}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-400/15 text-rose-300 ring-1 ring-rose-300/30">
              <ArrowUpFromLine size={18} strokeWidth={2.5} />
            </div>
          </div>
        </div>

        <div
          data-debit-card="true"
          className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-[#172542] via-[#201E46] to-[#341948] p-5 text-white shadow-lg ring-1 ring-indigo-400/25"
        >
          <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full bg-indigo-400/20 blur-2xl" />
          <div className="relative flex items-center justify-between">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/70">
                Net Cashflow
              </p>
              <p
                className={`mt-1.5 text-2xl font-black tracking-tight tabular-nums ${
                  netFlow >= 0 ? "text-white" : "text-rose-300"
                }`}
              >
                {netFlow >= 0 ? "+" : "-"}₹{Math.abs(netFlow).toLocaleString("en-IN")}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-400/15 text-indigo-300 ring-1 ring-indigo-300/30">
              <Wallet size={18} strokeWidth={2.5} />
            </div>
          </div>
        </div>
      </div>

      {/* LIST & FILTER */}
      <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
        {/* Toolbar: Segmented Tabs + Search + Quick Filter Pills (Screenshot Style) */}
        <div className="space-y-4 border-b border-slate-100 bg-slate-50/50 p-4 sm:p-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* All / Expenses / Income Segmented Bar */}
            <div className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1 sm:w-80">
              {(
                [
                  { id: "all", label: "All" },
                  { id: "expense", label: "Expenses" },
                  { id: "income", label: "Income" },
                ] as const
              ).map((tab) => {
                const active = typeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setTypeFilter(tab.id)}
                    className={`rounded-xl py-2 text-xs font-extrabold transition ${
                      active
                        ? "bg-white text-slate-900 shadow-sm"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="w-full sm:w-52">
              <CustomSelect
                value={selectedCategory}
                onChange={(val: string) => setSelectedCategory(val)}
                options={["All", ...CATEGORIES]}
                placeholder="Filter Category"
              />
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search transactions, notes, categories..."
              className="min-h-[44px] w-full rounded-2xl bg-white py-2.5 pl-10 pr-4 text-sm font-semibold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400"
            />
          </div>

          {/* Quick Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setThisMonthOnly((v) => !v)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                thisMonthOnly
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:text-slate-900"
              }`}
            >
              This Month
            </button>
            {["Food", "Shopping", "Transport", "Bills"].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() =>
                    setSelectedCategory(active ? "All" : cat)
                  }
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-indigo-600 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:text-slate-900"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() =>
                setSortBy((prev) => (prev === "high" ? "newest" : "high"))
              }
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                sortBy === "high"
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-slate-100 text-slate-600 ring-1 ring-slate-200 hover:text-slate-900"
              }`}
            >
              High to Low
            </button>
            <span className="ml-auto text-xs font-semibold text-slate-500 tabular-nums">
              {filteredExpenses.length}{" "}
              {filteredExpenses.length === 1 ? "transaction" : "transactions"}
            </span>
          </div>
        </div>

        {/* Nested Grouped Accordion List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16 text-slate-500">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            <p className="mt-3 text-sm font-bold">Loading transactions...</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-50 text-slate-300 ring-1 ring-inset ring-slate-100">
              <ReceiptText size={28} strokeWidth={2} />
            </div>
            <p className="mt-4 text-base font-bold text-slate-900">
              No transactions found
            </p>
            <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">
              Get started by adding your first transaction.
            </p>
            <button
              onClick={openAddModal}
              className="mt-6 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Add Transaction
            </button>
          </div>
        ) : (
          <div className="space-y-4 p-4 sm:p-6">
            {groupedData.map((month) => {
              const isMonthOpen = !!expandedMonths[month.month];

              return (
                <div
                  key={month.month}
                  className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50/50"
                >
                  {/* MONTH HEADER */}
                  <button
                    type="button"
                    onClick={() => toggleMonth(month.month)}
                    className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition hover:bg-slate-100/80 sm:px-5"
                  >
                    <h3 className="text-base font-extrabold tracking-tight text-slate-900 sm:text-lg">
                      {month.month}
                    </h3>

                    <div className="flex items-center gap-2.5">
                      <div className="flex flex-wrap items-center justify-end gap-1.5 text-xs font-bold tabular-nums">
                        {month.incomeTotal > 0 && (
                          <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-emerald-600 ring-1 ring-emerald-100">
                            + ₹{month.incomeTotal.toLocaleString("en-IN")}
                          </span>
                        )}
                        {month.expenseTotal > 0 && (
                          <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-rose-600 ring-1 ring-rose-100">
                            - ₹{month.expenseTotal.toLocaleString("en-IN")}
                          </span>
                        )}
                      </div>
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-slate-500 ring-1 ring-slate-200 transition-transform duration-200 ${
                          isMonthOpen ? "rotate-180" : ""
                        }`}
                      >
                        <ChevronDown size={16} strokeWidth={2.5} />
                      </div>
                    </div>
                  </button>

                  {isMonthOpen && (
                    <div className="space-y-5 border-t border-slate-100 bg-white p-4 sm:p-6">
                      {month.weeks.map((week) => {
                        const weekKey = `${month.month}-${week.week}`;
                        const isWeekOpen = !!expandedWeeks[weekKey];

                        return (
                          <div
                            key={week.week}
                            className="space-y-3 border-l-2 border-indigo-100 pl-3 sm:pl-5"
                          >
                            {/* WEEK HEADER */}
                            <button
                              type="button"
                              onClick={() => toggleWeek(weekKey)}
                              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-xl bg-indigo-50 px-3.5 py-2.5 text-left transition hover:bg-indigo-100"
                            >
                              <h4 className="text-xs font-extrabold uppercase tracking-wider text-indigo-600">
                                {week.week}
                              </h4>
                              <div className="flex items-center gap-2.5">
                                <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
                                  {week.incomeTotal > 0 && (
                                    <span className="rounded-md bg-white px-2 py-0.5 text-emerald-600">
                                      + ₹{week.incomeTotal.toLocaleString("en-IN")}
                                    </span>
                                  )}
                                  {week.expenseTotal > 0 && (
                                    <span className="rounded-md bg-white px-2 py-0.5 text-rose-600">
                                      - ₹{week.expenseTotal.toLocaleString("en-IN")}
                                    </span>
                                  )}
                                </div>
                                <ChevronDown
                                  size={15}
                                  strokeWidth={2.5}
                                  className={`text-indigo-500 transition-transform duration-200 ${
                                    isWeekOpen ? "rotate-180" : ""
                                  }`}
                                />
                              </div>
                            </button>

                            {isWeekOpen && (
                              <div className="space-y-4 pt-1">
                                {week.days.map((day) => {
                                  const dayKey = `${weekKey}-${day.day}`;
                                  const isDayOpen = !!expandedDays[dayKey];

                                  return (
                                    <div key={day.day} className="space-y-2.5">
                                      {/* DAY HEADER */}
                                      <button
                                        type="button"
                                        onClick={() => toggleDay(dayKey)}
                                        className="flex w-full flex-wrap items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-slate-500 transition hover:bg-slate-50"
                                      >
                                        <div className="flex items-center gap-2">
                                          <CalendarDays className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                          <h5 className="text-xs font-bold text-slate-700 sm:text-sm">
                                            {day.day}
                                          </h5>
                                        </div>
                                        <div className="flex items-center gap-2.5">
                                          <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                                            {day.incomeTotal > 0 && (
                                              <span className="text-emerald-600">
                                                + ₹{day.incomeTotal.toLocaleString("en-IN")}
                                              </span>
                                            )}
                                            {day.expenseTotal > 0 && (
                                              <span className="text-rose-600">
                                                - ₹{day.expenseTotal.toLocaleString("en-IN")}
                                              </span>
                                            )}
                                          </div>
                                          <ChevronDown
                                            size={14}
                                            className={`transition-transform duration-200 ${
                                              isDayOpen ? "rotate-180" : ""
                                            }`}
                                          />
                                        </div>
                                      </button>

                                      {/* TRANSACTIONS */}
                                      {isDayOpen && (
                                        <div className="grid gap-2.5">
                                          {day.transactions.map((expense) => {
                                            const isIncome =
                                              expense.type === "income";
                                            const excludeFromBudget =
                                              expense.showInWeeklyBudget ===
                                              false;

                                            const PrimaryIcon = isIncome
                                              ? ArrowDownToLine
                                              : CATEGORY_ICONS[
                                                  expense.category
                                                ] || ReceiptText;
                                            const BadgeIcon =
                                              CATEGORY_ICONS[
                                                expense.category
                                              ] || Tag;

                                            return (
                                              <div
                                                key={expense._id}
                                                className="group relative flex flex-col justify-between gap-4 rounded-2xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-100 transition-all hover:bg-slate-100 hover:ring-slate-200 sm:flex-row sm:items-center sm:p-5"
                                              >
                                                <div className="flex items-start gap-3.5 sm:items-center">
                                                  <div
                                                    data-debit-card="true"
                                                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-sm transition-colors ${
                                                      isIncome
                                                        ? "bg-gradient-to-br from-emerald-500 to-green-600 text-white"
                                                        : CATEGORY_TILE_STYLES[expense.category] ||
                                                          CATEGORY_TILE_STYLES.Other
                                                    }`}
                                                  >
                                                    <PrimaryIcon
                                                      strokeWidth={2.5}
                                                      className="h-5 w-5"
                                                    />
                                                  </div>
                                                  <div className="flex flex-col gap-1.5">
                                                    <h3 className="text-sm font-bold leading-tight text-slate-900 sm:text-base">
                                                      {expense.title}
                                                    </h3>

                                                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                                      <span className="flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 text-slate-600 ring-1 ring-slate-200">
                                                        <BadgeIcon className="h-3 w-3 opacity-75" />
                                                        {expense.category}
                                                      </span>

                                                      <span
                                                        className={`rounded-md px-2 py-0.5 ${
                                                          isIncome
                                                            ? "bg-emerald-100 text-emerald-800"
                                                            : "bg-white text-slate-600 ring-1 ring-slate-200"
                                                        }`}
                                                      >
                                                        {expense.type}
                                                      </span>

                                                      {!isIncome &&
                                                        excludeFromBudget && (
                                                          <span className="rounded-md bg-amber-100 px-2 py-0.5 text-amber-800">
                                                            Excluded
                                                          </span>
                                                        )}

                                                      <span className="flex items-center gap-1 whitespace-nowrap text-slate-400">
                                                        <Clock className="h-3 w-3" />
                                                        {new Date(
                                                          expense.date
                                                        ).toLocaleTimeString(
                                                          "en-IN",
                                                          {
                                                            hour: "numeric",
                                                            minute: "2-digit",
                                                            hour12: true,
                                                          }
                                                        )}
                                                      </span>
                                                    </div>

                                                    {(expense.description || expense.notes) && (
                                                      <p className="mt-1 line-clamp-2 text-xs font-medium leading-relaxed text-slate-600">
                                                        {expense.description || expense.notes}
                                                      </p>
                                                    )}
                                                  </div>
                                                </div>

                                                <div className="flex w-full items-center justify-between sm:w-auto sm:flex-col sm:items-end sm:gap-2.5">
                                                  <p
                                                    className={`text-lg font-black tracking-tight tabular-nums sm:text-xl ${
                                                      isIncome
                                                        ? "text-emerald-600"
                                                        : "text-slate-900"
                                                    }`}
                                                  >
                                                    {isIncome ? "+" : "-"} ₹
                                                    {Number(
                                                      expense.amount
                                                    ).toLocaleString("en-IN")}
                                                  </p>

                                                  <div className="flex gap-2">
                                                    <button
                                                      onClick={() =>
                                                        openEditModal(expense)
                                                      }
                                                      className="flex items-center justify-center rounded-xl bg-white p-2 text-slate-500 ring-1 ring-slate-200 transition-colors hover:bg-indigo-100 hover:text-indigo-600 hover:ring-indigo-200"
                                                      title="Edit"
                                                    >
                                                      <Pencil
                                                        size={15}
                                                        strokeWidth={2.5}
                                                      />
                                                    </button>
                                                    <button
                                                      onClick={() =>
                                                        handleDelete(
                                                          expense._id,
                                                          expense.type
                                                        )
                                                      }
                                                      className="flex items-center justify-center rounded-xl bg-white p-2 text-slate-500 ring-1 ring-slate-200 transition-colors hover:bg-rose-100 hover:text-rose-600 hover:ring-rose-200"
                                                      title="Delete"
                                                    >
                                                      <Trash2
                                                        size={15}
                                                        strokeWidth={2.5}
                                                      />
                                                    </button>
                                                  </div>
                                                </div>
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MOBILE FAB */}
      <button
        onClick={openAddModal}
        className="fixed bottom-24 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xl shadow-indigo-600/35 ring-2 ring-violet-400/40 transition-transform active:scale-95 md:hidden"
        aria-label="Add Transaction"
      >
        <Plus size={24} strokeWidth={2.5} />
      </button>

      {/* ADD / EDIT BOTTOM SHEET MODAL */}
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
                      {editingId ? "Edit Transaction" : "New Transaction"}
                    </h2>
                    <p className="text-xs font-medium text-white/65">
                      {editingId ? "Update your transaction details below" : "Add a new expense or income record"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  disabled={saving}
                  className="rounded-xl bg-white/10 p-2 text-white/80 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
                >
                  <X size={18} strokeWidth={2.5} />
                </button>
              </div>
            </div>

            <div className="overflow-y-auto overscroll-contain px-6 py-6 sm:p-8 [&::-webkit-scrollbar]:hidden">
              <form onSubmit={handleSubmit} className="space-y-5">
                {/* Mobile Drag Handle */}
                <div className="mx-auto -mt-2 mb-1 h-1.5 w-12 rounded-full bg-slate-200 sm:hidden" />

                {/* Expense / Income Segmented Switch */}
                <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-100 p-1.5">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, type: "expense" })}
                    className={`min-h-[44px] rounded-xl text-sm font-extrabold transition-all ${
                      form.type === "expense"
                        ? "bg-gradient-to-r from-violet-600 via-fuchsia-600 to-rose-500 text-white shadow-md shadow-rose-500/25"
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
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                      {CATEGORIES.map((cat) => {
                        const CatIcon = CATEGORY_ICONS[cat] || Tag;
                        const selected = form.category === cat;
                        const tileStyle =
                          CATEGORY_TILE_STYLES[cat] || CATEGORY_TILE_STYLES.Other;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setForm({ ...form, category: cat })}
                            className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl p-2.5 text-center text-[11px] font-extrabold transition-all active:scale-95 ${
                              selected
                                ? "bg-indigo-500/20 text-white ring-2 ring-indigo-400 shadow-md shadow-indigo-500/20"
                                : "bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-100"
                            }`}
                          >
                            <span
                              data-debit-card="true"
                              className={`flex h-8 w-8 items-center justify-center rounded-xl shadow-sm ${tileStyle}`}
                            >
                              <CatIcon size={15} strokeWidth={2.4} />
                            </span>
                            <span className="w-full truncate">{cat}</span>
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
                      <div className="h-7 w-12 rounded-full bg-slate-200 after:absolute after:left-[2px] after:top-[2px] after:h-6 after:w-6 after:rounded-full after:border after:border-gray-300 after:bg-white after:transition-all after:content-[''] peer-checked:bg-emerald-500 peer-checked:after:translate-x-full peer-checked:after:border-white peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-indigo-300" />
                    </label>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col gap-2.5 pt-2 sm:flex-row-reverse">
                  <button
                    type="submit"
                    disabled={saving}
                    className={`min-h-[50px] w-full rounded-2xl px-6 text-sm font-extrabold text-white shadow-lg transition active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 sm:w-auto ${
                      form.type === "income"
                        ? "bg-gradient-to-r from-emerald-600 to-teal-600 shadow-emerald-500/25 hover:from-emerald-500 hover:to-teal-500"
                        : "bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 shadow-indigo-500/30 hover:from-blue-500 hover:to-violet-500"
                    }`}
                  >
                    {saving ? "Saving..." : editingId ? "Save Changes" : "Save Transaction"}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={saving}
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
