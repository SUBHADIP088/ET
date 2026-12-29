"use client";

import { useMemo, useState } from "react";
import { Sparkles, TrendingUp, PieChart, BarChart2 } from "lucide-react";

interface AnalyticsExpense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
  type?: "expense" | "income";
}

interface WeeklyPoint {
  label: string;
  spent: number;
}

interface AnalyticsInsightsVisualsProps {
  expenses: AnalyticsExpense[];
  monthlyIncomeTotal: number;
  monthlySpent: number;
  monthlySavings: number;
  weeklyPoints: WeeklyPoint[];
  monthLabel: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  Food: "#f97316",
  Shopping: "#8b5cf6",
  Bills: "#3b82f6",
  Transport: "#06b6d4",
  Entertainment: "#ec4899",
  Healthcare: "#f43f5e",
  Education: "#6366f1",
  Travel: "#14b8a6",
  Groceries: "#84cc16",
  Other: "#64748b",
};

const FALLBACK_COLORS = [
  "#f97316",
  "#8b5cf6",
  "#3b82f6",
  "#06b6d4",
  "#ec4899",
  "#10b981",
  "#f59e0b",
];

function buildSmoothPath(points: { x: number; y: number }[]) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cpX = (p0.x + p1.x) / 2;
    d += ` C ${cpX} ${p0.y}, ${cpX} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

export default function AnalyticsInsightsVisuals({
  expenses,
  monthlyIncomeTotal,
  monthlySpent,
  monthlySavings,
  weeklyPoints,
  monthLabel,
}: AnalyticsInsightsVisualsProps) {
  const [catView, setCatView] = useState<"donut" | "list">("donut");

  // Compute category breakdown
  const categories = useMemo(() => {
    const map = new Map<string, number>();
    expenses
      .filter((e) => e.type !== "income")
      .forEach((e) => {
        const cat = e.category || "Other";
        map.set(cat, (map.get(cat) || 0) + (Number(e.amount) || 0));
      });

    const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
    return Array.from(map.entries())
      .map(([name, amount], idx) => ({
        name,
        amount,
        pct: total > 0 ? (amount / total) * 100 : 0,
        color:
          CATEGORY_COLORS[name] ||
          FALLBACK_COLORS[idx % FALLBACK_COLORS.length],
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [expenses]);

  // Build SVG spending trend curve coordinates
  const trendGeometry = useMemo(() => {
    const width = 520;
    const height = 175;
    const padX = 36;
    const padTop = 32;
    const padBottom = 28;
    const chartW = width - padX * 2;
    const chartH = height - padTop - padBottom;

    const pts =
      weeklyPoints.length > 0
        ? weeklyPoints
        : [
            { label: "W1", spent: 0 },
            { label: "W2", spent: 0 },
            { label: "W3", spent: 0 },
            { label: "W4", spent: 0 },
          ];

    const maxVal = Math.max(...pts.map((p) => p.spent), 1);
    const coords = pts.map((p, idx) => {
      const x =
        pts.length === 1
          ? padX + chartW / 2
          : padX + (idx / (pts.length - 1)) * chartW;
      const y = padTop + chartH - (p.spent / maxVal) * chartH;
      return { ...p, x, y };
    });

    const linePath = buildSmoothPath(coords);
    const baselineY = padTop + chartH;
    const areaPath =
      coords.length > 0
        ? `${linePath} L ${coords[coords.length - 1].x} ${baselineY} L ${coords[0].x} ${baselineY} Z`
        : "";

    return { width, height, padTop, baselineY, coords, linePath, areaPath, maxVal };
  }, [weeklyPoints]);

  // Donut chart geometry (circumference = 2 * pi * r)
  const donutSegments = useMemo(() => {
    const r = 56;
    const circumference = 2 * Math.PI * r;
    let offset = 0;
    return categories.map((cat) => {
      const dash = (cat.pct / 100) * circumference;
      const seg = {
        ...cat,
        dashArray: `${Math.max(dash - 2, 0)} ${circumference}`,
        dashOffset: -offset,
      };
      offset += dash;
      return seg;
    });
  }, [categories]);

  // Smart Insight calculation from real data
  const smartInsight = useMemo(() => {
    const topCat = categories[0];
    const savingsRate =
      monthlyIncomeTotal > 0
        ? ((monthlySavings / monthlyIncomeTotal) * 100).toFixed(1)
        : null;
    const today = new Date();
    const dayOfMonth = Math.max(today.getDate(), 1);
    const dailyAvg = Math.round(monthlySpent / dayOfMonth);

    if (monthlySpent === 0) {
      return `No expenses recorded for ${monthLabel} yet. Add transactions to unlock live spending trends and savings insights.`;
    }
    if (topCat && savingsRate !== null) {
      return `${topCat.name} is your top expense at ${topCat.pct.toFixed(
        0
      )}% (₹${topCat.amount.toLocaleString(
        "en-IN"
      )}). You're averaging ₹${dailyAvg.toLocaleString(
        "en-IN"
      )}/day with a ${savingsRate}% savings rate in ${monthLabel}.`;
    }
    if (topCat) {
      return `${topCat.name} accounts for ${topCat.pct.toFixed(
        0
      )}% (₹${topCat.amount.toLocaleString(
        "en-IN"
      )}) of your spending in ${monthLabel}, averaging ₹${dailyAvg.toLocaleString(
        "en-IN"
      )}/day.`;
    }
    return `You've spent ₹${monthlySpent.toLocaleString(
      "en-IN"
    )} in ${monthLabel}, averaging ₹${dailyAvg.toLocaleString("en-IN")}/day.`;
  }, [categories, monthlyIncomeTotal, monthlySavings, monthlySpent, monthLabel]);

  return (
    <div className="space-y-6">
      {/* 2-COLUMN VISUALS: SPENDING TREND + CATEGORY BREAKDOWN */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* SPENDING TREND AREA CHART */}
        <div className="overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
                <TrendingUp size={17} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Spending Trend
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Weekly flow in {monthLabel}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-extrabold text-indigo-600 ring-1 ring-indigo-100">
              {weeklyPoints.length} Weeks
            </span>
          </div>

          <div className="mt-4 w-full overflow-hidden">
            <svg
              viewBox={`0 0 ${trendGeometry.width} ${trendGeometry.height}`}
              className="h-44 w-full sm:h-48"
              role="img"
              aria-label="Weekly spending trend chart"
            >
              <defs>
                <linearGradient id="trendAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.38" />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                </linearGradient>
                <filter id="trendGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {/* Subtle Horizontal Gridlines */}
              {[0, 0.33, 0.66, 1].map((frac, idx) => {
                const y =
                  trendGeometry.padTop +
                  frac * (trendGeometry.baselineY - trendGeometry.padTop);
                return (
                  <line
                    key={idx}
                    x1="20"
                    x2={trendGeometry.width - 20}
                    y1={y}
                    y2={y}
                    stroke="rgba(148,163,184,0.14)"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Area Fill */}
              {trendGeometry.areaPath && (
                <path d={trendGeometry.areaPath} fill="url(#trendAreaGrad)" />
              )}

              {/* Smooth Violet Curve */}
              {trendGeometry.linePath && (
                <path
                  d={trendGeometry.linePath}
                  fill="none"
                  stroke="#8b5cf6"
                  strokeWidth="3"
                  strokeLinecap="round"
                  filter="url(#trendGlow)"
                />
              )}

              {/* Points & Labels */}
              {trendGeometry.coords.map((pt) => (
                <g key={pt.label}>
                  {pt.spent > 0 && (
                    <text
                      x={pt.x}
                      y={Math.max(pt.y - 12, 16)}
                      textAnchor="middle"
                      fill="#e2e8f0"
                      fontSize="11"
                      fontWeight="700"
                    >
                      ₹{pt.spent.toLocaleString("en-IN")}
                    </text>
                  )}
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill="#a78bfa"
                    stroke="#141c2b"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={trendGeometry.height - 6}
                    textAnchor="middle"
                    fill="#94a3b8"
                    fontSize="11"
                    fontWeight="600"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* CATEGORY BREAKDOWN DONUT + PROGRESS BARS */}
        <div className="overflow-hidden rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-900/5 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-100">
                <PieChart size={17} strokeWidth={2.5} />
              </div>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-slate-900">
                  Category Breakdown
                </h2>
                <p className="text-xs font-medium text-slate-500">
                  Where your money went in {monthLabel}
                </p>
              </div>
            </div>

            <div className="flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setCatView("donut")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                  catView === "donut"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                Donut
              </button>
              <button
                type="button"
                onClick={() => setCatView("list")}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold transition ${
                  catView === "list"
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }`}
              >
                List
              </button>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <BarChart2 size={28} className="text-slate-400" />
              <p className="mt-2 text-xs font-bold text-slate-500">
                No expense categories recorded for {monthLabel} yet.
              </p>
            </div>
          ) : catView === "donut" ? (
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
              {/* SVG Donut */}
              <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
                <svg
                  viewBox="0 0 150 150"
                  className="h-full w-full -rotate-90"
                  role="img"
                  aria-label="Category spending donut chart"
                >
                  <circle
                    cx="75"
                    cy="75"
                    r="56"
                    fill="none"
                    stroke="rgba(148,163,184,0.12)"
                    strokeWidth="20"
                  />
                  {donutSegments.map((seg) => (
                    <circle
                      key={seg.name}
                      cx="75"
                      cy="75"
                      r="56"
                      fill="none"
                      stroke={seg.color}
                      strokeWidth="20"
                      strokeDasharray={seg.dashArray}
                      strokeDashoffset={seg.dashOffset}
                      strokeLinecap="butt"
                    />
                  ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Total
                  </span>
                  <span className="text-sm font-black text-slate-900 tabular-nums">
                    ₹{monthlySpent.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              {/* Legend */}
              <div className="w-full flex-1 space-y-2.5">
                {categories.slice(0, 5).map((cat) => (
                  <div
                    key={cat.name}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="truncate font-bold text-slate-800">
                        {cat.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-[11px] font-semibold text-slate-400">
                        {cat.pct.toFixed(0)}%
                      </span>
                      <span className="font-extrabold text-slate-900">
                        ₹{cat.amount.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="mt-5 space-y-3.5">
              {categories.map((cat) => (
                <div key={cat.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-800">{cat.name}</span>
                    <span className="text-slate-600 tabular-nums">
                      {cat.pct.toFixed(0)}% · ₹{cat.amount.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.max(cat.pct, 3)}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SMART INSIGHT CALLOUT CARD */}
      <div className="flex items-start gap-3.5 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-slate-900/5 sm:items-center sm:p-5">
        <div
          data-debit-card="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-500/20"
        >
          <Sparkles size={18} strokeWidth={2.5} />
        </div>
        <div className="text-xs leading-relaxed text-slate-600 sm:text-sm">
          <strong className="font-extrabold text-slate-900">Smart Insight: </strong>
          {smartInsight}
        </div>
      </div>
    </div>
  );
}
