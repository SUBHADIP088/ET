"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownToLine,
  ReceiptText,
  CalendarDays,
  Utensils,
  Car,
  ShoppingBag,
  Receipt,
  Film,
  HeartPulse,
  GraduationCap,
  Plane,
  ShoppingCart,
  Tag,
  ChevronDown,
  ArrowUpRight,
} from "lucide-react";

interface Transaction {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  description?: string;
  notes?: string;
  type?: "expense" | "income";
}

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

function groupTransactions(transactions: Transaction[]) {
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
        transactions: Transaction[];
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

export default function RecentTransactions({
  transactions,
}: {
  transactions: Transaction[];
}) {
  const groupedData = groupTransactions(transactions);

  const [viewMode, setViewMode] = useState<"latest" | "grouped">("latest");
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [expandedWeeks, setExpandedWeeks] = useState<Record<string, boolean>>({});
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  const toggleMonth = (m: string) =>
    setExpandedMonths((prev) => ({ ...prev, [m]: !prev[m] }));
  const toggleWeek = (w: string) =>
    setExpandedWeeks((prev) => ({ ...prev, [w]: !prev[w] }));
  const toggleDay = (d: string) =>
    setExpandedDays((prev) => ({ ...prev, [d]: !prev[d] }));

  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-900/5">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
            <ReceiptText size={17} strokeWidth={2.5} />
          </div>
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-slate-900">
              Recent Transactions
            </h2>
            <p className="text-xs font-medium text-slate-500">
              {transactions.length}{" "}
              {transactions.length === 1 ? "record" : "records"} grouped by date
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {transactions.length > 0 && (
            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setViewMode("latest")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                  viewMode === "latest"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Latest
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grouped")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                  viewMode === "grouped"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                By Date
              </button>
            </div>
          )}
          <Link
            href="/expenses"
            className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-extrabold text-blue-600 transition hover:bg-blue-100"
          >
            View All
            <ArrowUpRight size={14} strokeWidth={2.5} />
          </Link>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-slate-400 ring-1 ring-slate-100">
            <ReceiptText size={24} />
          </div>
          <p className="mt-4 text-sm font-bold text-slate-900">
            No transactions yet
          </p>
          <p className="mt-1 text-xs font-medium text-slate-500">
            Add your first transaction to see it here.
          </p>
        </div>
      ) : viewMode === "latest" ? (
        <div className="divide-y divide-slate-100 px-4 py-2 sm:px-6">
          {transactions.slice(0, 6).map((txn) => {
            const isIncome = txn.type === "income";
            const PrimaryIcon = isIncome
              ? ArrowDownToLine
              : CATEGORY_ICONS[txn.category] || ReceiptText;
            const tileStyle = isIncome
              ? "bg-gradient-to-br from-emerald-500 to-green-600 text-white"
              : CATEGORY_TILE_STYLES[txn.category] || CATEGORY_TILE_STYLES.Other;

            return (
              <div
                key={txn._id}
                className="flex items-center justify-between gap-3 py-3.5 transition hover:opacity-95"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    data-debit-card="true"
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${tileStyle}`}
                  >
                    <PrimaryIcon strokeWidth={2.4} className="h-4 w-4 sm:h-5 sm:w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {txn.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-medium text-slate-500">
                      {new Date(txn.date).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                      })}{" "}
                      · {txn.category}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <p
                    className={`text-sm font-extrabold tabular-nums ${
                      isIncome ? "text-emerald-600" : "text-slate-900"
                    }`}
                  >
                    {isIncome ? "+" : "-"}₹{txn.amount.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            );
          })}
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
                {/* MONTH ACCORDION HEADER */}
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
                          +₹{month.incomeTotal.toLocaleString("en-IN")}
                        </span>
                      )}
                      {month.expenseTotal > 0 && (
                        <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-rose-600 ring-1 ring-rose-100">
                          -₹{month.expenseTotal.toLocaleString("en-IN")}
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
                  <div className="space-y-4 border-t border-slate-100 bg-white p-4 sm:p-5">
                    {month.weeks.map((week) => {
                      const weekKey = `${month.month}-${week.week}`;
                      const isWeekOpen = !!expandedWeeks[weekKey];

                      return (
                        <div
                          key={week.week}
                          className="space-y-3 border-l-2 border-indigo-100 pl-3 sm:pl-4"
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
                                    +₹{week.incomeTotal.toLocaleString("en-IN")}
                                  </span>
                                )}
                                {week.expenseTotal > 0 && (
                                  <span className="rounded-md bg-white px-2 py-0.5 text-rose-600">
                                    -₹{week.expenseTotal.toLocaleString("en-IN")}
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
                            <div className="space-y-3 pt-1">
                              {week.days.map((day) => {
                                const dayKey = `${weekKey}-${day.day}`;
                                const isDayOpen = !!expandedDays[dayKey];

                                return (
                                  <div key={day.day} className="space-y-2">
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
                                              +₹{day.incomeTotal.toLocaleString("en-IN")}
                                            </span>
                                          )}
                                          {day.expenseTotal > 0 && (
                                            <span className="text-rose-600">
                                              -₹{day.expenseTotal.toLocaleString("en-IN")}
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
                                      <div className="grid gap-2">
                                        {day.transactions.map((txn) => {
                                          const isIncome = txn.type === "income";
                                          const PrimaryIcon = isIncome
                                            ? ArrowDownToLine
                                            : CATEGORY_ICONS[txn.category] ||
                                              ReceiptText;
                                          const tileStyle = isIncome
                                            ? "bg-gradient-to-br from-emerald-500 to-green-600 text-white"
                                            : CATEGORY_TILE_STYLES[txn.category] ||
                                              CATEGORY_TILE_STYLES.Other;

                                          return (
                                            <div
                                              key={txn._id}
                                              className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 ring-1 ring-slate-100 transition hover:bg-slate-100 sm:p-4"
                                            >
                                              <div className="flex items-center gap-3.5">
                                                <div
                                                  data-debit-card="true"
                                                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl shadow-sm ${tileStyle}`}
                                                >
                                                  <PrimaryIcon
                                                    strokeWidth={2.4}
                                                    className="h-4 w-4 sm:h-5 sm:w-5"
                                                  />
                                                </div>
                                                <div>
                                                  <p className="text-sm font-bold text-slate-900">
                                                    {txn.title}
                                                  </p>
                                                  <p className="mt-0.5 text-xs font-medium text-slate-500">
                                                    {txn.category}
                                                  </p>
                                                  {(txn.description || txn.notes) && (
                                                    <p className="mt-0.5 line-clamp-1 text-[11px] font-medium text-slate-400">
                                                      {txn.description || txn.notes}
                                                    </p>
                                                  )}
                                                </div>
                                              </div>
                                              <div className="text-right">
                                                <p
                                                  className={`text-sm font-extrabold tabular-nums ${
                                                    isIncome
                                                      ? "text-emerald-600"
                                                      : "text-slate-900"
                                                  }`}
                                                >
                                                  {isIncome ? "+" : "-"}₹
                                                  {txn.amount.toLocaleString("en-IN")}
                                                </p>
                                                <p className="mt-0.5 text-[10px] font-semibold text-slate-400">
                                                  {new Date(
                                                    txn.date
                                                  ).toLocaleTimeString("en-IN", {
                                                    hour: "numeric",
                                                    minute: "2-digit",
                                                    hour12: true,
                                                  })}
                                                </p>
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
  );
}
