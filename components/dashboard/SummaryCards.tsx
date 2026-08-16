import { ArrowDownToLine, ArrowUpFromLine, Wallet } from "lucide-react";

interface SummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export default function SummaryCards({ totalIncome, totalExpense, balance }: SummaryCardsProps) {
  const cards = [
    {
      title: "Total Balance",
      value: balance,
      icon: Wallet,
      color: "text-indigo-600",
      bg: "bg-indigo-50",
    },
    {
      title: "Total Income",
      value: totalIncome,
      icon: ArrowDownToLine,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
    },
    {
      title: "Total Expenses",
      value: totalExpense,
      icon: ArrowUpFromLine,
      color: "text-rose-600",
      bg: "bg-rose-50",
    },
  ];

  return (
    <div className="grid gap-4 sm:gap-6 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            className="group relative overflow-hidden rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-900/5 transition-all hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {card.title}
                </p>
                <p className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900">
                  ₹{card.value.toLocaleString("en-IN")}
                </p>
              </div>
              <div className={`flex h-12 w-12 items-center justify-center rounded-full ${card.bg} ${card.color} transition-transform group-hover:scale-110`}>
                <Icon size={20} strokeWidth={2.5} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}