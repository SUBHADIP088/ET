"use client";

import { useEffect, useState } from "react";
import {
  Plus, Pencil, Trash2, X, Wallet, CalendarDays, Tag, FileText,
  Clock, ReceiptText, ChevronDown, ArrowDownToLine, ArrowUpFromLine,
  Utensils, Car, ShoppingBag, Receipt, Film, HeartPulse, GraduationCap, Plane, ShoppingCart
} from "lucide-react";

const CATEGORIES = [
  "Food", "Transport", "Shopping", "Bills", "Entertainment",
  "Healthcare", "Education", "Travel", "Groceries", "Other",
];

// Map categories to specific icons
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

interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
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
  const date = now.toLocaleDateString('en-CA');
  
  let h = now.getHours();
  const ampm = h >= 12 ? "PM" : "AM";
  h = h % 12 || 12;
  
  const hour = String(h).padStart(2, '0');
  const minute = String(now.getMinutes()).padStart(2, '0');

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

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [originalType, setOriginalType] = useState<"expense" | "income" | null>(null);
  
  const [form, setForm] = useState<ExpenseForm>(getInitialForm());
  const [saving, setSaving] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");

  /* =========================================
     FETCH EXPENSES & INCOME
  ========================================= */
  async function fetchTransactions() {
    try {
      setLoading(true);
      const [expenseRes, incomeRes] = await Promise.all([
        fetch("/api/expenses"),
        fetch("/api/income")
      ]);

      const expenseData = expenseRes.ok ? await expenseRes.json() : [];
      const incomeData = incomeRes.ok ? await incomeRes.json() : [];

      const combinedData: Expense[] = [
        ...expenseData.map((e: any) => ({ ...e, type: "expense" })),
        ...incomeData.map((i: any) => ({ ...i, category: i.source || "Income", type: "income" }))
      ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

      setExpenses(combinedData);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchTransactions();
  }, []);

  /* =========================================
     OPEN MODALS
  ========================================= */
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
    const date = d.toLocaleDateString('en-CA');
    
    let h = d.getHours();
    const ampm = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    
    const hour = String(h).padStart(2, '0');
    const minute = String(d.getMinutes()).padStart(2, '0');

    setForm({
      title: expense.title,
      amount: String(expense.amount),
      category: expense.category,
      date,
      hour,
      minute,
      ampm: ampm as "AM" | "PM",
      notes: expense.notes || "",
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
    }, 200);
  }

  /* =========================================
     SUBMIT
  ========================================= */
  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!form.title.trim() || !form.amount || Number(form.amount) <= 0 || !form.category || !form.date) {
      alert("Please fill in all required fields correctly.");
      return;
    }

    try {
      setSaving(true);
      
      let h24 = parseInt(form.hour);
      if (form.ampm === "PM" && h24 !== 12) h24 += 12;
      if (form.ampm === "AM" && h24 === 12) h24 = 0;
      
      const hourStr = String(h24).padStart(2, '0');
      const combinedDateTime = new Date(`${form.date}T${hourStr}:${form.minute}:00`);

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

      // Handle Collection Swapping natively
      if (editingId && originalType && originalType !== form.type) {
        const oldEndpoint = originalType === "income" ? "/api/income" : "/api/expenses";
        const delRes = await fetch(`${oldEndpoint}/${editingId}`, { method: "DELETE" });
        if (!delRes.ok) throw new Error("Failed to delete old record during type switch");

        const newEndpoint = form.type === "income" ? "/api/income" : "/api/expenses";
        const postRes = await fetch(newEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!postRes.ok) throw new Error("Failed to create new record during type switch");
        
      } else {
        const endpoint = form.type === "income" ? "/api/income" : "/api/expenses";
        const url = editingId ? `${endpoint}/${editingId}` : endpoint;
        const method = editingId ? "PUT" : "POST";

        const response = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });

        if (!response.ok) {
          const data = await response.json();
          alert(data.error || "Something went wrong");
          return;
        }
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

  /* =========================================
     DELETE
  ========================================= */
  async function handleDelete(id: string, type: "expense" | "income") {
    const confirmed = window.confirm("Are you sure you want to delete this transaction?");
    if (!confirmed) return;

    try {
      const endpoint = type === "income" ? "/api/income" : "/api/expenses";
      const response = await fetch(`${endpoint}/${id}`, { method: "DELETE" });
      const data = await response.json();

      if (!response.ok) {
        alert(data.error || "Failed to delete transaction");
        return;
      }
      await fetchTransactions();
    } catch (error) {
      console.error(error);
      alert("Something went wrong");
    }
  }

  const filteredExpenses = selectedCategory === "All"
    ? expenses
    : expenses.filter((expense) => expense.category === selectedCategory);

  const totalSpent = filteredExpenses
    .filter(e => e.type === "expense")
    .reduce((total, expense) => total + Number(expense.amount), 0);

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-4 sm:space-y-8 sm:p-6 md:p-8">
      
      {/* ================= HEADER ================= */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Transactions
          </h1>
          <p className="mt-1 text-sm font-medium text-slate-500 sm:mt-2">
            Track, manage, and review your daily income and spending.
          </p>
        </div>
        <button
          onClick={openAddModal}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all hover:bg-slate-800 active:scale-95 sm:w-auto"
        >
          <Plus size={18} strokeWidth={2.5} />
          Add Transaction
        </button>
      </div>

      {/* ================= SUMMARY CARDS ================= */}
      <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
        <div className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition hover:shadow-md sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600 transition-transform group-hover:scale-110">
              <Wallet size={24} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Filtered Expenses</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                ₹ {totalSpent.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 transition hover:shadow-md sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 transition-transform group-hover:scale-110">
              <FileText size={24} strokeWidth={2.5} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Number of Records</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                {filteredExpenses.length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* ================= LIST & FILTER ================= */}
      <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
        
        {/* Toolbar */}
        <div className="flex flex-col gap-4 border-b border-slate-50 bg-slate-50/50 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200">
              <ReceiptText size={14} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Transaction History</h2>
              <p className="text-xs font-medium text-slate-500">Showing {filteredExpenses.length} items</p>
            </div>
          </div>
          
          <div className="w-full sm:w-56">
            <CustomSelect
              value={selectedCategory}
              onChange={(val: string) => setSelectedCategory(val)}
              options={["All", ...CATEGORIES]}
              icon={Tag}
              placeholder="Filter Category"
            />
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-500">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
            <p className="mt-3 text-sm font-bold">Loading transactions...</p>
          </div>
        ) : filteredExpenses.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300 ring-1 ring-inset ring-slate-100">
              <ReceiptText size={28} strokeWidth={2} />
            </div>
            <p className="mt-4 text-base font-bold text-slate-900">No transactions found</p>
            <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">
              Get started by adding your first transaction or try changing your category filter.
            </p>
            <button
              onClick={openAddModal}
              className="mt-6 rounded-xl bg-slate-900 px-6 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Add Transaction
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {filteredExpenses.map((expense) => {
              const isIncome = expense.type === "income";
              const excludeFromBudget = expense.showInWeeklyBudget === false;
              
              // Resolve Icons dynamically
              const PrimaryIcon = isIncome ? ArrowDownToLine : (CATEGORY_ICONS[expense.category] || ReceiptText);
              const BadgeIcon = CATEGORY_ICONS[expense.category] || Tag;

              return (
                <div key={expense._id} className="group relative flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 transition-all hover:bg-slate-50/80 sm:px-8 sm:py-6">
                  
                  {/* Left side: Icon & Info */}
                  <div className="flex items-start gap-5 sm:items-center">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset transition-colors ${
                      isIncome ? 'bg-emerald-50 text-emerald-600 ring-emerald-200/50 group-hover:bg-emerald-100' : 'bg-slate-50 text-slate-600 ring-slate-200/50 group-hover:bg-slate-100'
                    }`}>
                      <PrimaryIcon size={20} strokeWidth={2.5} />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <h3 className="text-base font-bold text-slate-900 leading-tight">{expense.title}</h3>
                      
                      {/* Tags */}
                      <div className="flex flex-wrap items-center gap-2 text-[10px] sm:text-xs font-semibold uppercase tracking-wider text-slate-500">
                        <span className="flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-slate-600">
                          <BadgeIcon size={12} className="opacity-70" />
                          {expense.category}
                        </span>
                        
                        <span className={`rounded-md px-2 py-1 ${isIncome ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          {expense.type}
                        </span>
                        
                        {!isIncome && excludeFromBudget && (
                          <span className="rounded-md bg-amber-50 px-2 py-1 text-amber-700">
                            Excluded from Budget
                          </span>
                        )}
                        
                        <span className="flex items-center gap-1.5 whitespace-nowrap text-slate-400">
                          <Clock size={12} />
                          {formatDateTime(expense.date)}
                        </span>
                      </div>
                      
                      {/* Notes Section */}
                      {expense.notes && (
                        <p className="mt-0.5 text-xs font-medium text-slate-500 line-clamp-2 leading-relaxed">
                          {expense.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right side: Amount & Actions */}
                  <div className="flex w-full items-center justify-between sm:w-auto sm:flex-col sm:items-end sm:gap-3">
                    <p className={`text-xl font-black tracking-tight ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>
                      {isIncome ? "+" : "-"} ₹{Number(expense.amount).toLocaleString("en-IN")}
                    </p>
                    
                    <div className="flex gap-2 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                      <button
                        onClick={() => openEditModal(expense)}
                        className="flex items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-500 transition-colors hover:bg-indigo-100 hover:text-indigo-600"
                        title="Edit"
                      >
                        <Pencil size={16} strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={() => handleDelete(expense._id, expense.type)}
                        className="flex items-center justify-center rounded-xl bg-slate-100 p-2 text-slate-500 transition-colors hover:bg-rose-100 hover:text-rose-600"
                        title="Delete"
                      >
                        <Trash2 size={16} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ================= MODAL ================= */}
      {showModal && (
        <div 
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/20 p-4 backdrop-blur-sm transition-all sm:items-center"
          onMouseDown={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div 
            className="w-full max-w-lg animate-in slide-in-from-bottom-8 fade-in overflow-hidden rounded-3xl bg-white shadow-2xl ring-1 ring-slate-900/5 sm:slide-in-from-bottom-0 sm:zoom-in-95"
            onMouseDown={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-50 bg-slate-50/50 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-indigo-600 shadow-sm ring-1 ring-slate-200">
                  <ReceiptText size={18} strokeWidth={2.5} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {editingId ? "Edit Transaction" : "New Transaction"}
                  </h2>
                  <p className="text-xs font-medium text-slate-500">
                    {editingId ? "Update your transaction details." : "Enter the details of your transaction."}
                  </p>
                </div>
              </div>
              <button
                onClick={closeModal}
                disabled={saving}
                className="rounded-full p-2 text-slate-400 transition hover:bg-slate-200/50 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={20} strokeWidth={2.5} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
              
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

              {/* Title & Category Row */}
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    What was this for?
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="e.g. Lunch with friends"
                    autoFocus
                    className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400 placeholder:font-medium"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                    Amount
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      required
                      min="0"
                      step="0.01"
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

              {/* Date & Time Selector */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Date & Time
                </label>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  
                  {/* Stable Native Date Input */}
                  <div className="relative flex-1 min-w-0">
                    <CalendarDays size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="date"
                      required
                      value={form.date}
                      onChange={(e) => setForm({ ...form, date: e.target.value })}
                      className="w-full cursor-pointer rounded-xl bg-slate-50 py-3 pl-10 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500 [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:right-0 [&::-webkit-calendar-picker-indicator]:top-0 [&::-webkit-calendar-picker-indicator]:h-full [&::-webkit-calendar-picker-indicator]:w-full [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-0"
                    />
                  </div>

                  {/* Custom Time Selector Popover */}
                  <div className="flex-1 min-w-0">
                    <CustomTimePicker 
                      hour={form.hour} 
                      minute={form.minute} 
                      ampm={form.ampm} 
                      onChange={(h: string, m: string, a: "AM" | "PM") => setForm({ ...form, hour: h, minute: m, ampm: a })} 
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
                  Notes <span className="font-semibold text-slate-400 lowercase tracking-normal">(optional)</span>
                </label>
                <textarea
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Add any extra details..."
                  rows={2}
                  className="w-full resize-none rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400 placeholder:font-medium"
                />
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

              {/* Actions */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="w-full rounded-xl bg-slate-100 px-6 py-3 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:w-auto sm:py-2.5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full rounded-xl bg-slate-900 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 active:scale-95 disabled:pointer-events-none disabled:opacity-50 sm:w-auto sm:py-2.5"
                >
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Save Transaction"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

/* =========================================
   CUSTOM DROPDOWN COMPONENT
========================================= */
interface CustomSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: string[];
  placeholder: string;
  icon?: any;
}

function CustomSelect({ value, onChange, options, placeholder, icon: Icon }: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  
  // Resolve icon for currently selected value
  const SelectedIcon = CATEGORY_ICONS[value] || Icon || Tag;

  return (
    <div className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500"
      >
        <div className="flex items-center gap-3 overflow-hidden">
          <SelectedIcon size={16} className="shrink-0 text-slate-400" />
          <span className={`truncate ${value && value !== "All" ? "text-slate-900" : "text-slate-400 font-medium"}`}>
            {value === "All" ? "All Categories" : value || placeholder}
          </span>
        </div>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute left-0 top-full z-50 mt-2 max-h-60 w-full animate-in fade-in zoom-in-95 overflow-y-auto rounded-2xl bg-white p-1.5 shadow-xl ring-1 ring-slate-900/5 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300">
            {options.map((opt: string) => {
              const OptIcon = CATEGORY_ICONS[opt] || Tag;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => { onChange(opt); setIsOpen(false); }}
                  className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-left text-sm font-bold transition-colors ${
                    value === opt ? 'bg-indigo-50 text-indigo-600' : 'text-slate-700 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  {opt !== "All" && <OptIcon size={16} className={value === opt ? 'text-indigo-600' : 'text-slate-400'} />}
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

/* =========================================
   CUSTOM TIME PICKER POPOVER
========================================= */
interface CustomTimePickerProps {
  hour: string;
  minute: string;
  ampm: "AM" | "PM";
  onChange: (h: string, m: string, a: "AM" | "PM") => void;
}

function CustomTimePicker({ hour, minute, ampm, onChange }: CustomTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const minutes = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
  const ampms = ["AM", "PM"];

  return (
    <div className="relative w-full min-w-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between rounded-xl bg-slate-50 px-3 py-3 text-sm font-bold text-slate-900 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-100 focus:bg-white focus:ring-2 focus:ring-indigo-500"
      >
        <div className="flex items-center gap-2 overflow-hidden">
          <Clock size={16} className="shrink-0 text-slate-400" />
          <span className="truncate whitespace-nowrap">{hour}:{minute} {ampm}</span>
        </div>
        <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 top-full z-50 mt-2 flex h-48 w-[240px] origin-top-right animate-in fade-in zoom-in-95 gap-1 rounded-2xl bg-white p-2 shadow-xl ring-1 ring-slate-900/5 sm:left-0 sm:right-auto sm:origin-top-left">
            
            {/* Hours Column */}
            <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 sticky top-0 bg-slate-50/90 backdrop-blur-sm">Hour</div>
              <div className="pb-2">
                {hours.map(h => (
                  <button
                    key={`h-${h}`}
                    type="button"
                    onClick={() => onChange(h, minute, ampm)}
                    className={`block w-full py-2 text-center text-sm font-bold transition-colors ${hour === h ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200' : 'text-slate-600 hover:bg-slate-200'}`}
                  >
                    {h}
                  </button>
                ))}
              </div>
            </div>

            {/* Minutes Column */}
            <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 sticky top-0 bg-slate-50/90 backdrop-blur-sm">Min</div>
              <div className="pb-2">
                {minutes.map(m => (
                  <button
                    key={`m-${m}`}
                    type="button"
                    onClick={() => onChange(hour, m, ampm)}
                    className={`block w-full py-2 text-center text-sm font-bold transition-colors ${minute === m ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200' : 'text-slate-600 hover:bg-slate-200'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            {/* AM/PM Column */}
            <div className="flex-1 overflow-y-auto rounded-xl bg-slate-50 border border-slate-100 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              <div className="py-2 text-center text-[10px] font-bold uppercase tracking-wider text-slate-400 sticky top-0 bg-slate-50/90 backdrop-blur-sm">AM/PM</div>
              <div className="pb-2 flex flex-col h-full justify-center gap-1 px-1">
                {ampms.map(a => (
                  <button
                    key={a}
                    type="button"
                    onClick={() => { onChange(hour, minute, a as "AM"|"PM"); setIsOpen(false); }}
                    className={`block w-full rounded-lg py-3 text-center text-sm font-bold transition-colors ${ampm === a ? 'bg-indigo-100 text-indigo-700 shadow-sm ring-1 ring-indigo-200' : 'text-slate-600 hover:bg-slate-200'}`}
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

/* =========================================
   DATE FORMATTER
========================================= */
function formatDateTime(dateString: string) {
  const d = new Date(dateString);
  const dateObj = d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const timeObj = d.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${dateObj} • ${timeObj}`;
}