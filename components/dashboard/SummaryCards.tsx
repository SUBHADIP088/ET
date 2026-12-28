import { ArrowDownToLine, ArrowUpFromLine, Wallet } from "lucide-react";

interface SummaryCardsProps {
  totalIncome: number;
  totalExpense: number;
  balance: number;
}

export default function SummaryCards({
  totalIncome,
  totalExpense,
  balance,
}: SummaryCardsProps) {
  const cards = [
    {
      title: "Total Balance",
      value: balance,
      icon: Wallet,
      gradient:
        balance >= 0
          ? "bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-950 ring-indigo-400/25"
          : "bg-gradient-to-br from-slate-950 via-rose-950 to-red-900 ring-rose-400/25",
      orb: balance >= 0 ? "bg-indigo-400/25" : "bg-rose-400/25",
      iconWrap:
        balance >= 0
          ? "bg-indigo-400/15 text-indigo-300 ring-indigo-300/30"
          : "bg-rose-400/15 text-rose-300 ring-rose-300/30",
      valueColor: balance >= 0 ? "text-white" : "text-rose-300",
    },
    {
      title: "Total Income",
      value: totalIncome,
      icon: ArrowDownToLine,
      gradient:
        "bg-gradient-to-br from-slate-950 via-emerald-950 to-teal-900 ring-emerald-400/25",
      orb: "bg-emerald-400/25",
      iconWrap: "bg-emerald-400/15 text-emerald-300 ring-emerald-300/30",
      valueColor: "text-emerald-300",
    },
    {
      title: "Total Expenses",
      value: totalExpense,
      icon: ArrowUpFromLine,
      gradient:
        "bg-gradient-to-br from-slate-950 via-rose-950 to-red-950 ring-rose-400/25",
      orb: "bg-rose-400/25",
      iconWrap: "bg-rose-400/15 text-rose-300 ring-rose-300/30",
      valueColor: "text-rose-300",
    },
  ];

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <div
            key={card.title}
            data-debit-card="true"
            className={`group relative overflow-hidden rounded-[24px] p-6 text-white shadow-xl ring-1 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${card.gradient}`}
          >
            <div
              className={`pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full blur-3xl ${card.orb}`}
            />
            <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0.02)_42%,rgba(255,255,255,0)_60%)]" />

            <div className="relative flex flex-col justify-between gap-6">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-white/75">
                  {card.title}
                </p>
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 backdrop-blur-md transition-transform group-hover:scale-105 ${card.iconWrap}`}
                >
                  <Icon size={19} strokeWidth={2.5} />
                </div>
              </div>

              <div className="flex items-end justify-between gap-3">
                <p
                  className={`text-3xl font-black tracking-tight tabular-nums ${card.valueColor}`}
                >
                  ₹{card.value.toLocaleString("en-IN")}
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
      })}
    </div>
  );
}
