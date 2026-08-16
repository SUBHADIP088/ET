import { ArrowUpRight, ArrowDownRight, ReceiptText } from "lucide-react";

interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  type?: "expense" | "income";
}

export default function RecentTransactions({ expenses }: { expenses: Expense[] }) {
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
      
      {expenses.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-50 text-slate-400">
            <ReceiptText size={20} />
          </div>
          <p className="mt-4 text-sm font-bold text-slate-900">No transactions yet</p>
          <p className="mt-1 text-xs font-medium text-slate-500">Add your first transaction to see it here.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-50">
          {expenses.map((expense) => {
            const isIncome = expense.type === "income";

            return (
              <div key={expense._id} className="flex items-center justify-between p-5 transition-colors hover:bg-slate-50/80 sm:p-6">
                <div className="flex items-center gap-4">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ring-slate-200 ${isIncome ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-600'}`}>
                    {isIncome ? <ArrowDownRight size={16} strokeWidth={2.5} /> : <ArrowUpRight size={16} strokeWidth={2.5} />}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">{expense.title}</p>
                    <p className="text-xs font-medium text-slate-500">{expense.category}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`text-sm font-bold ${isIncome ? 'text-emerald-600' : 'text-slate-900'}`}>
                    {isIncome ? "+" : "-"} ₹ {expense.amount.toLocaleString("en-IN")}
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-400">
                    {new Date(expense.date).toLocaleDateString("en-IN", { month: 'short', day: 'numeric' })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}