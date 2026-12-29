"use client";

import { useState } from "react";
import {
  TrendingUp,
  Wallet,
  Layers,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  ChevronDown,
  Power,
  IndianRupee,
  Percent,
  Clock,
  LayoutGrid,
  CheckCircle2,
  CircleDashed,
  RefreshCw,
  Copy,
} from "lucide-react";
import {
  Investment,
  isEntryDone,
  getInterestSignedAmount,
  isInvestmentActive,
  isAfterEndDate,
  isMarketAssetType,
  isUnrealizedReturn,
  formatInvestmentType,
  getSubInvestmentsNet,
  getNetInvested,
  getNetInterest,
  getFdDailyInterestInfo,
  getInvestmentProfit,
  formatINR,
  formatDateShort,
} from "./types";

interface InvestmentDashboardTabProps {
  investments: Investment[];
  togglingId: string | null;
  onToggleStatus: (inv: Investment) => Promise<void>;
  onToggleFdInterest: (inv: Investment) => Promise<void>;
  onToggleEntryDone: (
    inv: Investment,
    kind: "sub" | "interest",
    entryId: string,
    nextIsDone: boolean
  ) => Promise<void>;
  onEdit: (inv: Investment) => void;
  onReinvest: (inv: Investment) => void;
  onCopy: (inv: Investment) => void;
  onDelete: (id: string) => void;
  onGoToAdd: () => void;
}

/** Subtle overlapping dual-circle card emblem */
function CardNetworkMark() {
  return (
    <div className="flex items-center -space-x-2.5 opacity-85" aria-hidden="true">
      <span className="h-6 w-6 rounded-full bg-white/30 backdrop-blur-sm ring-1 ring-white/25" />
      <span className="h-6 w-6 rounded-full bg-white/15 backdrop-blur-sm ring-1 ring-white/20" />
    </div>
  );
}

interface CardTheme {
  gradient: string;
  orbTop: string;
  orbBottom: string;
  border: string;
  accentText: string;
}

function getInvestmentCardTheme(
  type: string,
  active: boolean,
  isPositive: boolean
): CardTheme {
  // Inactive cards strictly use green (profit) or red (loss) background
  if (!active) {
    if (isPositive) {
      return {
        gradient: "bg-gradient-to-br from-emerald-800 via-emerald-700 to-teal-950",
        orbTop: "bg-emerald-400/25",
        orbBottom: "bg-teal-300/20",
        border: "ring-1 ring-emerald-300/35",
        accentText: "text-emerald-200",
      };
    }
    return {
      gradient: "bg-gradient-to-br from-rose-900 via-red-800 to-rose-950",
      orbTop: "bg-rose-400/25",
      orbBottom: "bg-orange-400/15",
      border: "ring-1 ring-rose-300/35",
      accentText: "text-rose-200",
    };
  }

  // Active cards get distinct luxury metal debit-card finishes by asset type
  const upper = formatInvestmentType(type).toUpperCase();
  if (upper.includes("GOLD")) {
    return {
      gradient: "bg-gradient-to-br from-amber-800 via-yellow-700 to-stone-950",
      orbTop: "bg-amber-300/30",
      orbBottom: "bg-yellow-500/20",
      border: "ring-1 ring-amber-300/35",
      accentText: "text-amber-200",
    };
  }
  if (upper.includes("STOCK")) {
    return {
      gradient: "bg-gradient-to-br from-zinc-900 via-slate-900 to-neutral-950",
      orbTop: "bg-indigo-500/25",
      orbBottom: "bg-cyan-400/15",
      border: "ring-1 ring-white/15",
      accentText: "text-sky-200",
    };
  }
  if (upper.includes("FIXED DEPOSIT")) {
    return {
      gradient: "bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950",
      orbTop: "bg-blue-400/25",
      orbBottom: "bg-indigo-400/20",
      border: "ring-1 ring-blue-300/20",
      accentText: "text-blue-200",
    };
  }
  if (upper.includes("RECURRING DEPOSIT")) {
    return {
      gradient: "bg-gradient-to-br from-slate-900 via-purple-950 to-indigo-950",
      orbTop: "bg-fuchsia-400/20",
      orbBottom: "bg-violet-400/20",
      border: "ring-1 ring-purple-300/20",
      accentText: "text-purple-200",
    };
  }
  if (upper.includes("BOND")) {
    return {
      gradient: "bg-gradient-to-br from-slate-900 via-teal-950 to-cyan-950",
      orbTop: "bg-teal-400/20",
      orbBottom: "bg-cyan-400/20",
      border: "ring-1 ring-teal-300/20",
      accentText: "text-teal-200",
    };
  }

  return {
    gradient: "bg-gradient-to-br from-slate-900 via-slate-800 to-indigo-950",
    orbTop: "bg-indigo-400/25",
    orbBottom: "bg-sky-400/15",
    border: "ring-1 ring-white/15",
    accentText: "text-indigo-200",
  };
}

export default function InvestmentDashboardTab({
  investments,
  togglingId,
  onToggleStatus,
  onToggleFdInterest,
  onToggleEntryDone,
  onEdit,
  onReinvest,
  onCopy,
  onDelete,
  onGoToAdd,
}: InvestmentDashboardTabProps) {
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});
  const [cardFilter, setCardFilter] = useState<"all" | "active" | "inactive">("active");

  const activeInvestments = investments.filter(isInvestmentActive);
  const inactiveInvestments = investments.filter((inv) => !isInvestmentActive(inv));

  // Strictly active investments only for top KPI cards
  const activeProfit = activeInvestments.reduce(
    (sum, inv) => sum + getInvestmentProfit(inv),
    0
  );
  const totalActiveInvested = activeInvestments.reduce(
    (sum, inv) => sum + getNetInvested(inv),
    0
  );
  const activeInitialPrincipal = activeInvestments.reduce(
    (sum, inv) => sum + (Number(inv.amount) || 0),
    0
  );
  const activeSubNet = totalActiveInvested - activeInitialPrincipal;
  const activeReturnPct =
    totalActiveInvested > 0 ? (activeProfit / totalActiveInvested) * 100 : 0;

  const displayedInvestments =
    cardFilter === "all"
      ? investments
      : cardFilter === "active"
      ? activeInvestments
      : inactiveInvestments;

  function toggleCardDetails(id: string) {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  return (
    <div className="space-y-8">
      {/* TOP PORTFOLIO HERO CARD + ASSET ALLOCATION (MATCHING MIDNIGHT FINTECH THEME) */}
      {(() => {
        const currentPortfolioValue = totalActiveInvested + activeProfit;
        const allocationPalette = [
          "bg-teal-400",
          "bg-violet-500",
          "bg-amber-400",
          "bg-blue-500",
          "bg-rose-400",
          "bg-emerald-400",
        ];
        const byTypeMap = new Map<string, number>();
        activeInvestments.forEach((inv) => {
          const label = formatInvestmentType(inv.type);
          const val = Math.max(0, getNetInvested(inv) + getInvestmentProfit(inv));
          byTypeMap.set(label, (byTypeMap.get(label) || 0) + val);
        });
        const allocations = Array.from(byTypeMap.entries())
          .map(([label, value], idx) => ({
            label,
            value,
            pct:
              currentPortfolioValue > 0
                ? (value / currentPortfolioValue) * 100
                : 0,
            color: allocationPalette[idx % allocationPalette.length],
          }))
          .sort((a, b) => b.value - a.value);

        return (
          <div className="space-y-5">
            {/* Hero Portfolio Value Card (Deep Indigo -> Teal Gradient) */}
            <div
              data-debit-card="true"
              className={`group relative overflow-hidden rounded-[26px] p-6 text-white shadow-2xl transition-all duration-300 sm:p-7 ${
                activeProfit >= 0
                  ? "bg-gradient-to-br from-[#1D1E42] via-[#152D40] to-[#11434A] ring-1 ring-teal-400/30"
                  : "bg-gradient-to-br from-[#23193E] via-[#311A2E] to-[#451726] ring-1 ring-rose-400/30"
              }`}
            >
              <div
                className={`pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full blur-3xl ${
                  activeProfit >= 0 ? "bg-teal-400/20" : "bg-rose-400/20"
                }`}
              />
              <div className="pointer-events-none absolute -bottom-16 -left-10 h-44 w-44 rounded-full bg-indigo-400/20 blur-3xl" />
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.09)_0%,rgba(255,255,255,0.01)_45%,rgba(255,255,255,0)_65%)]" />

              <div className="relative space-y-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-slate-300/80">
                      Total Portfolio Value (Active)
                    </p>
                    <p className="mt-1.5 text-3xl font-black tracking-tight text-white tabular-nums sm:text-4xl">
                      {formatINR(currentPortfolioValue)}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold ring-1 backdrop-blur-sm ${
                          activeProfit >= 0
                            ? "bg-emerald-500/15 text-emerald-300 ring-emerald-400/30"
                            : "bg-rose-500/15 text-rose-300 ring-rose-400/30"
                        }`}
                      >
                        {activeProfit >= 0 ? (
                          <TrendingUp size={13} strokeWidth={2.5} />
                        ) : (
                          <ArrowDownRight size={13} strokeWidth={2.5} />
                        )}
                        {formatINR(activeProfit, true)} (
                        {activeReturnPct >= 0 ? "+" : ""}
                        {activeReturnPct.toFixed(2)}%)
                      </span>
                      <span className="inline-flex items-center rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold text-white/85 ring-1 ring-white/15">
                        {activeInvestments.length} Active{" "}
                        {activeInvestments.length === 1 ? "Holding" : "Holdings"}
                      </span>
                    </div>
                  </div>
                  <CardNetworkMark />
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-4 text-xs font-semibold text-slate-300">
                  <span className="inline-flex items-center gap-1.5">
                    <Wallet size={13} className="text-teal-300" />
                    Invested:{" "}
                    <strong className="font-extrabold text-white tabular-nums">
                      {formatINR(totalActiveInvested)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <IndianRupee size={13} className="text-indigo-300" />
                    Base:{" "}
                    <strong className="font-extrabold text-white tabular-nums">
                      {formatINR(activeInitialPrincipal)}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers size={13} className="text-violet-300" />
                    Sub-Investments Net:{" "}
                    <strong className="font-extrabold text-white tabular-nums">
                      {formatINR(activeSubNet, true)}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            {/* Segmented Asset Allocation Card */}
            {allocations.length > 0 && (
              <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-sm font-extrabold tracking-tight text-slate-900">
                    Asset Allocation
                  </h3>
                  <span className="text-xs font-bold text-slate-500">
                    {allocations.length}{" "}
                    {allocations.length === 1 ? "Category" : "Categories"}
                  </span>
                </div>

                {/* Multi-Segment Progress Bar */}
                <div className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200/70 gap-0.5">
                  {allocations.map((item) => (
                    <div
                      key={item.label}
                      style={{ width: `${Math.max(item.pct, 2)}%` }}
                      className={`h-full first:rounded-l-full last:rounded-r-full ${item.color}`}
                      title={`${item.label}: ${item.pct.toFixed(1)}%`}
                    />
                  ))}
                </div>

                {/* Legend */}
                <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
                  {allocations.map((item) => (
                    <div key={item.label} className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 shrink-0 rounded-full ${item.color}`}
                      />
                      <div>
                        <p className="text-xs font-bold text-slate-800 leading-none">
                          {item.label}
                        </p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
                          {item.pct.toFixed(1)}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Growth Performance SVG Curve (matching image_e9e754 Part 1) */}
            {activeInvestments.length > 0 && (() => {
              const sortedByDate = [...activeInvestments].sort(
                (a, b) =>
                  new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
              );
              let runningVal = 0;
              const pts = sortedByDate.map((inv) => {
                runningVal += getNetInvested(inv) + getInvestmentProfit(inv);
                return {
                  label: formatDateShort(inv.startDate),
                  val: runningVal,
                };
              });
              if (pts.length === 1) {
                pts.unshift({ label: "Start", val: Math.max(0, pts[0].val * 0.85) });
              }
              const w = 520;
              const h = 130;
              const padX = 24;
              const padY = 18;
              const maxV = Math.max(...pts.map((p) => p.val), 1);
              const minV = Math.min(...pts.map((p) => p.val), 0);
              const span = Math.max(maxV - minV, 1);
              const coords = pts.map((p, idx) => ({
                x: padX + (idx / Math.max(pts.length - 1, 1)) * (w - padX * 2),
                y: padY + (1 - (p.val - minV) / span) * (h - padY * 2),
                ...p,
              }));
              let d = `M ${coords[0].x} ${coords[0].y}`;
              for (let i = 0; i < coords.length - 1; i++) {
                const cpX = (coords[i].x + coords[i + 1].x) / 2;
                d += ` C ${cpX} ${coords[i].y}, ${cpX} ${coords[i + 1].y}, ${coords[i + 1].x} ${coords[i + 1].y}`;
              }
              const areaD = `${d} L ${coords[coords.length - 1].x} ${h - padY} L ${coords[0].x} ${h - padY} Z`;

              return (
                <div className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 sm:p-6">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold tracking-tight text-slate-900">
                      Growth Performance
                    </h3>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-600 ring-1 ring-emerald-200 tabular-nums">
                      {formatINR(currentPortfolioValue)} ({activeReturnPct >= 0 ? "+" : ""}
                      {activeReturnPct.toFixed(1)}%)
                    </span>
                  </div>
                  <svg
                    viewBox={`0 0 ${w} ${h}`}
                    className="mt-3 h-32 w-full"
                    role="img"
                    aria-label="Portfolio growth performance curve"
                  >
                    <defs>
                      <linearGradient id="invGrowthGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#34d399" stopOpacity="0.32" />
                        <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    <path d={areaD} fill="url(#invGrowthGrad)" />
                    <path
                      d={d}
                      fill="none"
                      stroke="#34d399"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                    <circle
                      cx={coords[coords.length - 1].x}
                      cy={coords[coords.length - 1].y}
                      r="5"
                      fill="#34d399"
                      stroke="#141c2b"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
              );
            })()}

          </div>
        );
      })()}

      {/* BOTTOM CARDS: SLEEK DEBIT CARDS WITH ACCORDION DETAILS */}
      <div className="space-y-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-900 text-white shadow-sm">
              <LayoutGrid size={18} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-slate-900">
                Your Investment Cards
              </h2>
              <p className="text-xs font-medium text-slate-500">
                {activeInvestments.length} active · {inactiveInvestments.length} inactive
              </p>
            </div>
          </div>

          {/* Filter Pills */}
          <div className="inline-flex self-start rounded-xl bg-slate-200/70 p-1 sm:self-auto">
            {(
              [
                { id: "all", label: `All (${investments.length})` },
                { id: "active", label: `Active (${activeInvestments.length})` },
                { id: "inactive", label: `Inactive (${inactiveInvestments.length})` },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCardFilter(opt.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  cardFilter === opt.id
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {displayedInvestments.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-3xl bg-white px-6 py-16 text-center shadow-sm ring-1 ring-slate-900/5">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300 ring-1 ring-inset ring-slate-100">
              <LayoutGrid size={28} strokeWidth={2} />
            </div>
            <p className="mt-4 text-base font-bold text-slate-900">
              No investments to display
            </p>
            <p className="mt-1 max-w-md text-xs font-medium text-slate-500">
              Add an investment or switch the filter above to see your holdings.
            </p>
            {investments.length === 0 && (
              <button
                onClick={onGoToAdd}
                className="mt-5 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition hover:bg-slate-800"
              >
                Add Your First Investment
              </button>
            )}
          </div>
        ) : (
          <div className="grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
            {displayedInvestments.map((inv) => {
              const active = isInvestmentActive(inv);
              const subNet = getSubInvestmentsNet(inv);
              const netInvested = getNetInvested(inv);
              const netInterest = getNetInterest(inv);
              const fdInfo = getFdDailyInterestInfo(inv);
              const realizedProfit = getInvestmentProfit(inv);
              const isPositive = realizedProfit >= 0;
              const isMarket = isMarketAssetType(inv.type);
              const unrealized = isUnrealizedReturn(inv);
              const maturedCalc =
                !isMarket &&
                isAfterEndDate(inv) &&
                inv.endAmount !== null &&
                inv.endAmount !== undefined;
              const returnPct =
                netInvested > 0 ? (realizedProfit / netInvested) * 100 : 0;
              const pendingCount =
                (inv.subInvestments || []).filter((s) => !isEntryDone(s)).length +
                (inv.interests || []).filter((i) => !isEntryDone(i)).length;
              const isExpanded = !!expandedCards[inv._id];
              const isToggling = togglingId === inv._id;

              const fullTypeLabel = formatInvestmentType(inv.type);
              const theme = getInvestmentCardTheme(inv.type, active, isPositive);

              const fourthMetricLabel =
                isMarket && active ? "Current Value" : "End Amount";
              const fourthMetricValue =
                isMarket && active
                  ? inv.currentValue !== null && inv.currentValue !== undefined
                    ? formatINR(inv.currentValue)
                    : "—"
                  : inv.endAmount !== null && inv.endAmount !== undefined
                  ? formatINR(inv.endAmount)
                  : isMarket &&
                    inv.currentValue !== null &&
                    inv.currentValue !== undefined
                  ? formatINR(inv.currentValue)
                  : "—";

              return (
                <div
                  key={inv._id}
                  data-debit-card="true"
                  className={`group relative flex flex-col overflow-hidden rounded-[24px] text-white shadow-xl transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl ${theme.gradient} ${theme.border}`}
                >
                  {/* Metallic sheen & ambient glow orbs */}
                  <div
                    className={`pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full blur-3xl ${theme.orbTop}`}
                  />
                  <div
                    className={`pointer-events-none absolute -bottom-16 -left-12 h-44 w-44 rounded-full blur-3xl ${theme.orbBottom}`}
                  />
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.14)_0%,rgba(255,255,255,0.03)_38%,rgba(255,255,255,0)_55%)]" />
                  <div className="pointer-events-none absolute inset-[1px] rounded-[23px] ring-1 ring-inset ring-white/10" />

                  {/* SLEEK DEBIT CARD FRONT FACE (ONLY REAL DATA, NO CHIP/NFC/FAKE NUMBERS) */}
                  <div className="relative flex flex-col justify-between gap-5 p-5 sm:p-6">
                    {/* Top Row: Type + Status Toggle + Edit/Delete */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-lg bg-white/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white ring-1 ring-white/20 backdrop-blur-md">
                          {fullTypeLabel}
                        </span>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => onToggleStatus(inv)}
                          title={
                            active
                              ? "Click to mark as Inactive"
                              : "Click to mark as Active"
                          }
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider ring-1 backdrop-blur-md transition active:scale-95 disabled:opacity-50 ${
                            active
                              ? "bg-emerald-400/20 text-emerald-200 ring-emerald-300/35 hover:bg-emerald-400/30"
                              : "bg-black/30 text-white/90 ring-white/25 hover:bg-black/45"
                          }`}
                        >
                          <Power size={10} strokeWidth={2.5} />
                          {isToggling
                            ? "Updating..."
                            : active
                            ? "Active"
                            : "Inactive"}
                        </button>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {active ? (
                          <button
                            type="button"
                            onClick={() => onCopy(inv)}
                            className="rounded-lg bg-white/10 p-1.5 text-white/85 ring-1 ring-white/15 backdrop-blur-sm transition hover:bg-indigo-500/40 hover:text-white hover:ring-indigo-300/40"
                            title="Copy Investment"
                            aria-label="Copy Investment"
                          >
                            <Copy size={13} strokeWidth={2.5} />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onReinvest(inv)}
                            className="rounded-lg bg-emerald-400/25 p-1.5 text-emerald-100 ring-1 ring-emerald-300/40 backdrop-blur-sm transition hover:bg-emerald-400/45 hover:text-white"
                            title="Reinvest"
                            aria-label="Reinvest"
                          >
                            <RefreshCw size={13} strokeWidth={2.5} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEdit(inv)}
                          className="rounded-lg bg-white/10 p-1.5 text-white/80 ring-1 ring-white/15 backdrop-blur-sm transition hover:bg-white/25 hover:text-white"
                          title="Edit Investment"
                          aria-label="Edit Investment"
                        >
                          <Pencil size={13} strokeWidth={2.5} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(inv._id)}
                          className="rounded-lg bg-white/10 p-1.5 text-white/80 ring-1 ring-white/15 backdrop-blur-sm transition hover:bg-rose-500/40 hover:text-white hover:ring-rose-300/40"
                          title="Delete Investment"
                          aria-label="Delete Investment"
                        >
                          <Trash2 size={13} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>

                    {/* Primary Balance & Return Row */}
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/55">
                          Net Invested
                        </p>
                        <p className="mt-0.5 text-2xl font-black tracking-tight text-white tabular-nums">
                          {formatINR(netInvested)}
                        </p>
                      </div>
                      {netInvested > 0 && (
                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-extrabold tabular-nums ring-1 backdrop-blur-md ${
                            isPositive
                              ? "bg-emerald-400/20 text-emerald-200 ring-emerald-300/35"
                              : "bg-rose-400/25 text-rose-100 ring-rose-300/40"
                          }`}
                        >
                          {returnPct >= 0 ? "+" : ""}
                          {returnPct.toFixed(1)}%
                        </span>
                      )}
                    </div>

                    {/* Return Highlight Row */}
                    <div>
                      <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-white/55">
                        {unrealized ? "Unrealized Return" : "Realized Return"}
                      </p>
                      <p
                        className={`mt-0.5 flex items-center gap-1 text-lg font-black tracking-tight tabular-nums ${
                          isPositive ? "text-emerald-300" : "text-rose-300"
                        }`}
                      >
                        {isPositive ? (
                          <ArrowUpRight size={17} strokeWidth={2.5} />
                        ) : (
                          <ArrowDownRight size={17} strokeWidth={2.5} />
                        )}
                        {formatINR(realizedProfit, true)}
                      </p>
                    </div>

                    {/* Cardholder Name + Start / End Dates Footer */}
                    <div className="flex items-end justify-between gap-3 border-t border-white/10 pt-3.5">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-extrabold uppercase tracking-[0.1em] text-white drop-shadow-sm">
                          {inv.name || `${fullTypeLabel} Investment`}
                        </h3>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
                          <div>
                            <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-white/50">
                              Start Date
                            </p>
                            <p className="font-mono text-[11px] font-bold tracking-wider text-white/90">
                              {formatDateShort(inv.startDate)}
                            </p>
                          </div>
                          {inv.endDate && (
                            <div>
                              <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-white/50">
                                End Date
                              </p>
                              <p className="font-mono text-[11px] font-bold tracking-wider text-white/90">
                                {formatDateShort(inv.endDate)}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                      <CardNetworkMark />
                    </div>
                  </div>

                  {/* ACCORDION TRIGGER BAR FOR ALL DETAILS */}
                  <button
                    type="button"
                    onClick={() => toggleCardDetails(inv._id)}
                    aria-expanded={isExpanded}
                    className="relative flex w-full items-center justify-between border-t border-white/15 bg-black/30 px-5 py-3 text-[11px] font-extrabold uppercase tracking-wider text-white/85 backdrop-blur-md transition hover:bg-black/40 hover:text-white sm:px-6"
                  >
                    <span className="flex flex-wrap items-center gap-2">
                      <span>{isExpanded ? "Hide Details" : "View Details"}</span>
                      {pendingCount > 0 && (
                        <span className="rounded bg-amber-400/25 px-1.5 py-0.5 text-[10px] font-extrabold normal-case tracking-normal text-amber-200 ring-1 ring-amber-300/35">
                          {pendingCount} Not Done
                        </span>
                      )}
                    </span>
                    <ChevronDown
                      size={15}
                      strokeWidth={2.5}
                      className={`text-white/75 transition-transform duration-200 ${
                        isExpanded ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {/* EXPANDABLE ACCORDION CONTENT */}
                  {isExpanded && (
                    <div className="relative space-y-4 border-t border-white/10 bg-black/35 p-5 backdrop-blur-md sm:p-6">
                      {/* Description */}
                      {inv.description && (
                        <div className="rounded-xl bg-white/10 px-3.5 py-2.5 ring-1 ring-white/10">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                            Description
                          </p>
                          <p className="mt-1 text-xs font-medium leading-relaxed text-white/90">
                            {inv.description}
                          </p>
                        </div>
                      )}

                      {/* 2x2 Detailed Metrics Grid */}
                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                            Initial Amount
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-white tabular-nums">
                            {formatINR(inv.amount)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                            Net Invested
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-white tabular-nums">
                            {formatINR(netInvested)}
                          </p>
                          {subNet !== 0 && (
                            <p className={`mt-0.5 text-[10px] font-semibold ${theme.accentText}`}>
                              Sub-Investments: {formatINR(subNet, true)}
                            </p>
                          )}
                        </div>

                        <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                            Profit / Loss (
                            {(inv.interests || []).filter(isEntryDone).length}/
                            {inv.interests?.length || 0})
                          </p>
                          <p
                            className={`mt-1 text-sm font-extrabold tabular-nums ${
                              netInterest >= 0 ? "text-emerald-300" : "text-rose-300"
                            }`}
                          >
                            {formatINR(netInterest, true)}
                          </p>
                        </div>

                        <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/10">
                          <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                            {fourthMetricLabel}
                          </p>
                          <p className="mt-1 text-sm font-extrabold text-white tabular-nums">
                            {fourthMetricValue}
                          </p>
                          {isMarket &&
                            !active &&
                            inv.currentValue !== null &&
                            inv.currentValue !== undefined &&
                            inv.endAmount !== null &&
                            inv.endAmount !== undefined && (
                              <p className="mt-0.5 text-[10px] font-semibold text-white/65">
                                Current Value: {formatINR(inv.currentValue)}
                              </p>
                            )}
                        </div>
                      </div>

                      {maturedCalc && (
                        <p className="text-[11px] font-semibold text-white/70">
                          Return Formula: End Amount + Interest − Net Invested
                        </p>
                      )}

                      {/* Fixed Deposit Daily Accrued Return Box */}
                      {fdInfo.eligible && (
                        <div className="rounded-xl bg-white/10 p-3 ring-1 ring-white/15">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-white/90">
                              <Clock size={12} strokeWidth={2.5} />
                              <span>Fixed Deposit Daily Return</span>
                            </div>
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={() => onToggleFdInterest(inv)}
                              className={`rounded-lg px-2.5 py-1 text-[10px] font-extrabold transition active:scale-95 disabled:opacity-50 ${
                                fdInfo.enabled
                                  ? "bg-white text-slate-900 hover:bg-white/90"
                                  : "bg-white/15 text-white/75 ring-1 ring-white/20 hover:bg-white/25"
                              }`}
                            >
                              {fdInfo.enabled ? "Auto ON · Disable" : "Auto OFF · Enable"}
                            </button>
                          </div>
                          <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-white/75">
                            <span className="font-mono">
                              {formatINR(fdInfo.interestPerDay)}/day × {fdInfo.elapsedDays}/
                              {fdInfo.totalDays} days
                            </span>
                            <span
                              className={`font-extrabold tabular-nums ${
                                fdInfo.enabled
                                  ? fdInfo.accruedInterest >= 0
                                    ? "text-emerald-300"
                                    : "text-rose-300"
                                  : "text-white/40 line-through"
                              }`}
                            >
                              {formatINR(fdInfo.accruedInterest, true)}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Sub-Investments List */}
                      {inv.subInvestments?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/55">
                            Sub-Investments ({inv.subInvestments.length})
                          </p>
                          {inv.subInvestments.map((s) => {
                            const done = isEntryDone(s);
                            const signedVal = getInterestSignedAmount(s);
                            return (
                              <div
                                key={s._id}
                                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ring-1 ${
                                  done
                                    ? "bg-white/10 ring-white/10"
                                    : "bg-amber-400/15 ring-amber-300/30"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-semibold text-white/70">
                                    {formatDateShort(s.date)}
                                  </span>
                                  <span
                                    className={`font-bold tabular-nums ${
                                      !done
                                        ? "text-white/45 line-through"
                                        : signedVal < 0
                                        ? "text-rose-300"
                                        : "text-sky-200"
                                    }`}
                                  >
                                    {formatINR(signedVal, true)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  disabled={isToggling}
                                  onClick={() =>
                                    onToggleEntryDone(inv, "sub", s._id, !done)
                                  }
                                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold transition active:scale-95 disabled:opacity-50 ${
                                    done
                                      ? "bg-emerald-400/25 text-emerald-200 ring-1 ring-emerald-300/30 hover:bg-emerald-400/35"
                                      : "bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/35 hover:bg-amber-400/35"
                                  }`}
                                >
                                  {done ? (
                                    <>
                                      <CheckCircle2 size={10} />
                                      Done
                                    </>
                                  ) : (
                                    <>
                                      <CircleDashed size={10} />
                                      Not Done
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Interest / Profit & Loss Entries List */}
                      {inv.interests?.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-extrabold uppercase tracking-wider text-white/55">
                            Interest / Profit &amp; Loss Entries ({inv.interests.length})
                          </p>
                          {inv.interests.map((it) => {
                            const done = isEntryDone(it);
                            const signedVal = getInterestSignedAmount(it);
                            return (
                              <div
                                key={it._id}
                                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ring-1 ${
                                  done
                                    ? "bg-white/10 ring-white/10"
                                    : "bg-amber-400/15 ring-amber-300/30"
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-[11px] font-semibold text-white/70">
                                    {formatDateShort(it.date)}
                                  </span>
                                  <span
                                    className={`font-bold tabular-nums ${
                                      !done
                                        ? "text-white/45 line-through"
                                        : signedVal < 0
                                        ? "text-rose-300"
                                        : "text-emerald-300"
                                    }`}
                                  >
                                    {formatINR(signedVal, true)}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  disabled={isToggling}
                                  onClick={() =>
                                    onToggleEntryDone(inv, "interest", it._id, !done)
                                  }
                                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold transition active:scale-95 disabled:opacity-50 ${
                                    done
                                      ? "bg-emerald-400/25 text-emerald-200 ring-1 ring-emerald-300/30 hover:bg-emerald-400/35"
                                      : "bg-amber-400/25 text-amber-200 ring-1 ring-amber-300/35 hover:bg-amber-400/35"
                                  }`}
                                >
                                  {done ? (
                                    <>
                                      <CheckCircle2 size={10} />
                                      Done
                                    </>
                                  ) : (
                                    <>
                                      <CircleDashed size={10} />
                                      Not Done
                                    </>
                                  )}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
