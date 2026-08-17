"use client";

import { useState } from "react";
import { 
   ReceiptText, CalendarDays,
  Utensils, Car, ShoppingBag, Receipt, Film, HeartPulse, 
  GraduationCap, Plane, ShoppingCart, Tag, ArrowDownToLine, ChevronDown
} from "lucide-react";

interface Transaction {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  type?: "expense" | "income";
}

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

// Grouping Function (Month -> Week -> Day with Totals)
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

  transactions.forEach(txn => {
    const d = new Date(txn.date);
    const monthName = d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

    const dayOfWeek = d.getDay() === 0 ? 6 : d.getDay() - 1;
    const weekStart = new Date(d);
    weekStart.setDate(d.getDate() - dayOfWeek);
    const weekName = `Week of ${weekStart.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}`;

    const dayName = d.toLocaleDateString('en-IN', { weekday: 'long', month: 'short', day: 'numeric' });

    let monthGroup = grouped.find(m => m.month === monthName);
    if (!monthGroup) {
      monthGroup = { month: monthName, incomeTotal: 0, expenseTotal: 0, weeks: [] };
      grouped.push(monthGroup);
    }

    let weekGroup = monthGroup.weeks.find(w => w.week === weekName);
    if (!weekGroup) {
      weekGroup = { week: weekName, incomeTotal: 0, expenseTotal: 0, days: [] };
      monthGroup.weeks.push(weekGroup);
    }

    let dayGroup = weekGroup.days.find(dy => dy.day === dayName);
    if (!dayGroup) {
      dayGroup = { day: dayName, incomeTotal: 0, expenseTotal: 0, transactions: [] };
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

export default function RecentTransactions({ transactions }: { transactions: Transaction[] }) {
  const groupedData = groupTransactions(transactions);

  // State to manage collapsible accordions (defaults to false meaning CLOSED)
  const [expandedMonths, setExpandedMonths] = useState<Record<string, boolean>>({});
  const [expandedWeeks, setExpandedWeeks] = useState<Record<string, boolean>>({});
  const [expandedDays, setExpandedDays] = useState<Record<string, boolean>>({});

  const toggleMonth = (m: string) => setExpandedMonths(prev => ({ ...prev, [m]: !prev[m] }));
  const toggleWeek = (w: string) => setExpandedWeeks(prev => ({ ...prev, [w]: !prev[w] }));
  const toggleDay = (d: string) => setExpandedDays(prev => ({ ...prev, [d]: !prev[d] }));

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
      <div className="flex items-center justify-between border-b border-slate-50 bg-slate-50/50 p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200">
            <ReceiptText size={14} strokeWidth={2.5} />
          </div>
          <h2 className="text-base font-bold text-slate-900">
            Recent Transactions
          </h2>
        </div>
        <a href="/expenses" className="text-xs font-bold uppercase tracking-wider text-indigo-600 hover:text-indigo-700">
          View all
        </a>
      </div>
      
      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400">
            <ReceiptText size={20} />
          </div>
          <p className="mt-4 text-sm font-bold text-slate-900">No transactions yet</p>
          <p className="mt-1 text-xs font-medium text-slate-500">Add your first transaction to see it here.</p>
        </div>
      ) : (
        <div className="p-4 sm:p-6 space-y-6">
          {groupedData.map((month) => {
            const isMonthOpen = !!expandedMonths[month.month]; // Returns false by default

            return (
              <div key={month.month} className="space-y-4">
                
                {/* MONTH HEADER */}
                <div 
                  onClick={() => toggleMonth(month.month)}
                  className="sticky top-0 z-10 flex cursor-pointer items-center justify-between border-b border-slate-100 bg-white/90 pb-3 pt-2 backdrop-blur transition-colors hover:bg-slate-50/50"
                >
                  <h3 className="text-lg sm:text-xl font-black tracking-tight text-slate-900">{month.month}</h3>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold">
                      {month.incomeTotal > 0 && <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-600">+ ₹{month.incomeTotal.toLocaleString("en-IN")}</span>}
                      {month.expenseTotal > 0 && <span className="rounded bg-rose-50 px-2 py-0.5 text-rose-600">- ₹{month.expenseTotal.toLocaleString("en-IN")}</span>}
                    </div>
                    <div className={`flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-transform duration-300 ${isMonthOpen ? "rotate-180" : ""}`}>
                      <ChevronDown size={18} />
                    </div>
                  </div>
                </div>

                {isMonthOpen && (
                  <div className="space-y-6 pt-1 animate-in slide-in-from-top-2 fade-in duration-300">
                    {month.weeks.map((week) => {
                      const weekKey = `${month.month}-${week.week}`;
                      const isWeekOpen = !!expandedWeeks[weekKey]; // Returns false by default

                      return (
                        <div key={week.week} className="pl-2 sm:pl-4 border-l-2 border-indigo-100 space-y-4">
                          
                          {/* WEEK HEADER */}
                          <div 
                            onClick={() => toggleWeek(weekKey)}
                            className="flex cursor-pointer flex-wrap items-center justify-between gap-2 rounded-lg bg-indigo-50 px-3 py-2 transition-colors hover:bg-indigo-100"
                          >
                            <h4 className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-indigo-600">
                              {week.week}
                            </h4>
                            <div className="flex items-center gap-3">
                              <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold">
                                {week.incomeTotal > 0 && <span className="rounded bg-white px-1.5 py-0.5 text-emerald-600">+ ₹{week.incomeTotal.toLocaleString("en-IN")}</span>}
                                {week.expenseTotal > 0 && <span className="rounded bg-white px-1.5 py-0.5 text-rose-600">- ₹{week.expenseTotal.toLocaleString("en-IN")}</span>}
                              </div>
                              <ChevronDown size={16} className={`text-indigo-500 transition-transform duration-300 ${isWeekOpen ? "rotate-180" : ""}`} />
                            </div>
                          </div>

                          {isWeekOpen && (
                            <div className="space-y-4 pt-1 animate-in slide-in-from-top-2 fade-in duration-300">
                              {week.days.map(day => {
                                const dayKey = `${weekKey}-${day.day}`;
                                const isDayOpen = !!expandedDays[dayKey]; // Returns false by default

                                return (
                                  <div key={day.day} className="space-y-2">
                                    
                                    {/* DAY HEADER */}
                                    <div 
                                      onClick={() => toggleDay(dayKey)}
                                      className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-2 py-1 text-slate-500 transition-colors hover:bg-slate-50 rounded-md"
                                    >
                                      <div className="flex items-center gap-2">
                                        <CalendarDays className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                                        <h5 className="text-xs sm:text-sm font-semibold text-slate-700">{day.day}</h5>
                                      </div>
                                      <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-bold">
                                          {day.incomeTotal > 0 && <span className="text-emerald-600">+ ₹{day.incomeTotal.toLocaleString("en-IN")}</span>}
                                          {day.expenseTotal > 0 && <span className="text-rose-600">- ₹{day.expenseTotal.toLocaleString("en-IN")}</span>}
                                        </div>
                                        <ChevronDown size={14} className={`transition-transform duration-300 ${isDayOpen ? "rotate-180" : ""}`} />
                                      </div>
                                    </div>

                                    {/* TRANSACTIONS */}
                                    {isDayOpen && (
                                      <div className="grid gap-2 animate-in slide-in-from-top-1 fade-in duration-200">
                                        {day.transactions.map((txn) => {
                                          const isIncome = txn.type === "income";
                                          const PrimaryIcon = isIncome ? ArrowDownToLine : (CATEGORY_ICONS[txn.category] || ReceiptText);
                                          
                                          return (
                                            <div key={txn._id} className="group flex items-center justify-between rounded-xl bg-slate-50 p-3 sm:p-4 transition-colors hover:bg-slate-100 ring-1 ring-slate-100">
                                              <div className="flex items-center gap-3 sm:gap-4">
                                                <div className={`flex h-8 w-8 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${isIncome ? 'bg-emerald-100 text-emerald-700 ring-emerald-200' : 'bg-white text-slate-600 ring-slate-200'}`}>
                                                  <PrimaryIcon size={16} strokeWidth={2.5} className="sm:w-5 sm:h-5" />
                                                </div>
                                                <div>
                                                  <p className="text-xs sm:text-sm font-bold text-slate-900">{txn.title}</p>
                                                  <p className="text-[10px] sm:text-xs font-medium text-slate-500">{txn.category}</p>
                                                </div>
                                              </div>
                                              <div className="text-right">
                                                <p className={`text-xs sm:text-sm font-bold ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>
                                                  {isIncome ? "+" : "-"} ₹{txn.amount.toLocaleString("en-IN")}
                                                </p>
                                                <p className="mt-0.5 text-[9px] sm:text-[10px] font-medium text-slate-400">
                                                  {new Date(txn.date).toLocaleTimeString("en-IN", { hour: 'numeric', minute: '2-digit', hour12: true })}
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