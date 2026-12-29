"use client";

import { useState } from "react";
import {
  Plus,
  Trash2,
  CalendarDays,
  Settings2,
  X,
  TrendingUp,
  Layers,
  Power,
  Clock,
  CheckCircle2,
  CircleDashed,
  FileText,
  Sparkles,
  Tag,
} from "lucide-react";
import {
  EntryOperation,
  Investment,
  InvestmentTypeOption,
  isFDType,
  isMarketAssetType,
  isEntryDone,
  getInterestSignedAmount,
  isInvestmentActive,
  formatINR,
  toDateInputValue,
} from "./types";

interface DraftEntry {
  _id: string;
  operation: EntryOperation;
  amount: string;
  date: string;
  isDone: boolean;
}

export interface InvestmentPayload {
  name: string;
  startDate: string;
  amount: number;
  type: string;
  isActive: boolean;
  autoFdInterest: boolean;
  currentValue: number | null;
  endDate: string | null;
  endAmount: number | null;
  description: string;
  subInvestments: {
    _id: string;
    operation: EntryOperation;
    amount: number;
    date: string;
    isDone: boolean;
  }[];
  interests: {
    _id: string;
    operation: EntryOperation;
    amount: number;
    date: string;
    isDone: boolean;
  }[];
}

interface InvestmentFormPanelProps {
  initialData?: (Omit<Investment, "_id"> & { _id?: string }) | null;
  submitLabel?: string;
  investmentTypes: InvestmentTypeOption[];
  saving: boolean;
  onSubmit: (payload: InvestmentPayload) => Promise<void>;
  onCancel?: () => void;
  onAddType: (name: string) => Promise<boolean>;
  onDeleteType: (typeOpt: InvestmentTypeOption) => Promise<void>;
}

function todayStr() {
  return new Date().toLocaleDateString("en-CA");
}

function makeLocalId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export default function InvestmentFormPanel({
  initialData,
  submitLabel,
  investmentTypes,
  saving,
  onSubmit,
  onCancel,
  onAddType,
  onDeleteType,
}: InvestmentFormPanelProps) {
  const [name, setName] = useState<string>(initialData?.name || "");
  const [isActive, setIsActive] = useState<boolean>(
    initialData ? isInvestmentActive(initialData) : true
  );
  const [autoFdInterest, setAutoFdInterest] = useState<boolean>(
    initialData ? initialData.autoFdInterest !== false : true
  );
  const [startDate, setStartDate] = useState<string>(
    initialData ? toDateInputValue(initialData.startDate) : todayStr()
  );
  const [amount, setAmount] = useState<string>(
    initialData ? String(initialData.amount) : ""
  );
  const [type, setType] = useState<string>(
    initialData?.type || investmentTypes[0]?.name || "Fixed Deposit"
  );
  const [currentValue, setCurrentValue] = useState<string>(
    initialData?.currentValue !== null && initialData?.currentValue !== undefined
      ? String(initialData.currentValue)
      : ""
  );
  const [endDate, setEndDate] = useState<string>(
    initialData?.endDate ? toDateInputValue(initialData.endDate) : ""
  );
  const [endAmount, setEndAmount] = useState<string>(
    initialData?.endAmount !== null && initialData?.endAmount !== undefined
      ? String(initialData.endAmount)
      : ""
  );
  const [description, setDescription] = useState<string>(
    initialData?.description || ""
  );

  const [subInvestments, setSubInvestments] = useState<DraftEntry[]>(() =>
    (initialData?.subInvestments || []).map((s) => ({
      _id: s._id || makeLocalId(),
      operation: "add",
      amount: String(getInterestSignedAmount(s)),
      date: toDateInputValue(s.date) || todayStr(),
      isDone: isEntryDone(s),
    }))
  );

  const [interests, setInterests] = useState<DraftEntry[]>(() =>
    (initialData?.interests || []).map((i) => ({
      _id: i._id || makeLocalId(),
      operation: "add",
      amount: String(getInterestSignedAmount(i)),
      date: toDateInputValue(i.date) || todayStr(),
      isDone: isEntryDone(i),
    }))
  );

  const [showTypeManager, setShowTypeManager] = useState(false);
  const [newTypeName, setNewTypeName] = useState("");
  const [typeBusy, setTypeBusy] = useState(false);

  const isFD = isFDType(type);
  const isMarketAsset = isMarketAssetType(type);

  // Live preview math — ONLY Done entries are counted
  const baseAmt = Number(amount) || 0;
  const subNet = subInvestments.reduce((sum, item) => {
    if (!item.isDone) return sum;
    return sum + (Number(item.amount) || 0);
  }, 0);
  const netInvested = baseAmt + subNet;

  const netInterest = interests.reduce((sum, item) => {
    if (!item.isDone) return sum;
    return sum + (Number(item.amount) || 0);
  }, 0);

  const pendingSubCount = subInvestments.filter((s) => !s.isDone).length;
  const pendingIntCount = interests.filter((i) => !i.isDone).length;

  let fdPreviewPerDay = 0;
  let fdPreviewTotalDays = 0;
  if (isFD && startDate && endDate && endAmount.trim() !== "") {
    const s = new Date(`${startDate}T00:00:00`).getTime();
    const e = new Date(`${endDate}T00:00:00`).getTime();
    if (!isNaN(s) && !isNaN(e) && e >= s) {
      fdPreviewTotalDays = Math.max(
        1,
        Math.round((e - s) / (1000 * 60 * 60 * 24))
      );
      fdPreviewPerDay = (Number(endAmount) - netInvested) / fdPreviewTotalDays;
    }
  }

  async function handleCreateType() {
    const trimmed = newTypeName.trim();
    if (!trimmed) return;
    setTypeBusy(true);
    try {
      const ok = await onAddType(trimmed);
      if (ok) {
        setType(trimmed);
        setNewTypeName("");
      }
    } finally {
      setTypeBusy(false);
    }
  }

  async function handleRemoveType(opt: InvestmentTypeOption) {
    setTypeBusy(true);
    try {
      await onDeleteType(opt);
      if (type === opt.name) {
        const remaining = investmentTypes.filter((t) => t._id !== opt._id);
        setType(remaining[0]?.name || "");
      }
    } finally {
      setTypeBusy(false);
    }
  }

  function addEntryRow(kind: "sub" | "interest") {
    const newRow: DraftEntry = {
      _id: makeLocalId(),
      operation: "add",
      amount: "",
      date: todayStr(),
      isDone: true,
    };
    if (kind === "sub") {
      setSubInvestments((prev) => [...prev, newRow]);
    } else {
      setInterests((prev) => [...prev, newRow]);
    }
  }

  function updateEntryRow(
    kind: "sub" | "interest",
    id: string,
    patch: Partial<DraftEntry>
  ) {
    const updater = (prev: DraftEntry[]) =>
      prev.map((row) => (row._id === id ? { ...row, ...patch } : row));
    if (kind === "sub") setSubInvestments(updater);
    else setInterests(updater);
  }

  function removeEntryRow(kind: "sub" | "interest", id: string) {
    const updater = (prev: DraftEntry[]) => prev.filter((row) => row._id !== id);
    if (kind === "sub") setSubInvestments(updater);
    else setInterests(updater);
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (
      !name.trim() ||
      !startDate ||
      !amount ||
      Number(amount) <= 0 ||
      !type.trim()
    ) {
      alert(
        "Please fill in Investment Name, Start Date, Amount (> 0), and Type."
      );
      return;
    }

    if (isFD && (!endDate || endAmount.trim() === "")) {
      alert(
        "For Fixed Deposit investments, End Date and End Amount are compulsory."
      );
      return;
    }

    const validSubs = subInvestments
      .filter(
        (s) => !isNaN(Number(s.amount)) && Number(s.amount) !== 0 && s.date
      )
      .map((s) => ({
        _id: s._id,
        operation: "add" as EntryOperation,
        amount: Number(s.amount),
        date: new Date(`${s.date}T12:00:00`).toISOString(),
        isDone: s.isDone,
      }));

    const validInterests = interests
      .filter(
        (i) => !isNaN(Number(i.amount)) && Number(i.amount) !== 0 && i.date
      )
      .map((i) => ({
        _id: i._id,
        operation: "add" as EntryOperation,
        amount: Number(i.amount),
        date: new Date(`${i.date}T12:00:00`).toISOString(),
        isDone: i.isDone,
      }));

    await onSubmit({
      name: name.trim(),
      startDate: new Date(`${startDate}T12:00:00`).toISOString(),
      amount: Number(amount),
      type: type.trim(),
      isActive,
      autoFdInterest,
      currentValue: currentValue.trim() !== "" ? Number(currentValue) : null,
      endDate: endDate ? new Date(`${endDate}T12:00:00`).toISOString() : null,
      endAmount: endAmount.trim() !== "" ? Number(endAmount) : null,
      description: description.trim(),
      subInvestments: validSubs,
      interests: validInterests,
    });

    if (!initialData) {
      setName("");
      setIsActive(true);
      setAutoFdInterest(true);
      setStartDate(todayStr());
      setAmount("");
      setCurrentValue("");
      setEndDate("");
      setEndAmount("");
      setDescription("");
      setSubInvestments([]);
      setInterests([]);
    }
  }

  const availableTypeNames = Array.from(
    new Set([
      ...investmentTypes.map((t) => t.name),
      ...(type ? [type] : []),
    ])
  );

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5">
      {/* LIVE DEBIT-CARD PREVIEW + STATUS SWITCHER */}
      <div
        data-debit-card="true"
        className="relative overflow-hidden rounded-[22px] bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 p-5 text-white shadow-xl ring-1 ring-indigo-400/25"
      >
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-indigo-400/25 blur-3xl" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,rgba(255,255,255,0.1)_0%,rgba(255,255,255,0)_55%)]" />
        <div className="relative grid grid-cols-2 gap-4 sm:grid-cols-3 sm:items-center">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/60">
              Net Invested
            </p>
            <p className="mt-1 text-xl font-black tracking-tight text-white tabular-nums">
              {formatINR(netInvested)}
            </p>
            {pendingSubCount > 0 && (
              <p className="mt-0.5 text-[10px] font-semibold text-amber-300">
                {pendingSubCount} not done yet
              </p>
            )}
          </div>
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/60">
              Profit / Loss
            </p>
            <p
              className={`mt-1 text-xl font-black tracking-tight tabular-nums ${
                netInterest >= 0 ? "text-emerald-300" : "text-rose-300"
              }`}
            >
              {formatINR(netInterest, true)}
            </p>
            {pendingIntCount > 0 && (
              <p className="mt-0.5 text-[10px] font-semibold text-amber-300">
                {pendingIntCount} not done yet
              </p>
            )}
          </div>
          <div className="col-span-2 sm:col-span-1">
            <p className="mb-1.5 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-white/60">
              <Power size={10} />
              Status
            </p>
            <div className="flex rounded-xl bg-black/35 p-1 ring-1 ring-white/15">
              <button
                type="button"
                onClick={() => setIsActive(true)}
                className={`flex-1 rounded-lg py-2 text-xs font-extrabold transition-all ${
                  isActive
                    ? "bg-emerald-500 text-slate-950 shadow-sm"
                    : "text-white/70 hover:text-white"
                }`}
              >
                Active
              </button>
              <button
                type="button"
                onClick={() => setIsActive(false)}
                className={`flex-1 rounded-lg py-2 text-xs font-extrabold transition-all ${
                  !isActive
                    ? "bg-white/20 text-white shadow-sm ring-1 ring-white/25"
                    : "text-white/70 hover:text-white"
                }`}
              >
                Inactive
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 1: CORE DETAILS */}
      <div className="space-y-4 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/80 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <Sparkles size={14} strokeWidth={2.5} />
            </div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Core Details
            </h3>
          </div>
          <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-extrabold text-rose-600">
            * Required
          </span>
        </div>

        {/* Hero Initial Amount Input */}
        <div className="rounded-2xl bg-white p-4 text-center ring-1 ring-slate-200/80">
          <label className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400">
            Initial Investment Amount <span className="text-rose-500">*</span>
          </label>
          <div className="mt-1.5 flex items-center justify-center gap-1">
            <span className="text-2xl font-black text-slate-400">₹</span>
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              onWheel={(e) => (e.target as HTMLInputElement).blur()}
              placeholder="0.00"
              className="w-44 bg-transparent text-center text-3xl font-black tracking-tight text-slate-900 outline-none placeholder:text-slate-300 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
            />
          </div>
        </div>

        {/* Investment Name + Start Date */}
        <div className="grid gap-4 sm:grid-cols-12">
          <div className="sm:col-span-7">
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Investment Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. SBI 3-Year Fixed Deposit, Nifty 50 SIP"
              className="min-h-[48px] w-full rounded-xl bg-white px-4 py-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:ring-2 focus:ring-indigo-500 sm:text-sm placeholder:font-medium placeholder:text-slate-400"
            />
          </div>

          <div className="sm:col-span-5">
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              Start Date <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="min-h-[48px] w-full rounded-xl bg-white py-3 pl-10 pr-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:ring-2 focus:ring-indigo-500 sm:text-sm"
              />
            </div>
          </div>
        </div>

        {/* 1-Tap Investment Type Pills + Manage Types */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <label className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              <Tag size={12} />
              Investment Type <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => setShowTypeManager((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-extrabold text-indigo-600 transition hover:bg-indigo-100"
            >
              <Settings2 size={12} />
              {showTypeManager ? "Done" : "Add / Delete Types"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {availableTypeNames.map((t) => {
              const selected = type === t;
              const upper = t.toUpperCase();
              const accentClass = upper.includes("STOCK")
                ? selected
                  ? "bg-violet-500/20 text-violet-200 ring-2 ring-violet-400"
                  : "bg-violet-500/10 text-slate-300 ring-1 ring-violet-400/25 hover:bg-violet-500/15"
                : upper.includes("GOLD") || upper.includes("FIXED")
                ? selected
                  ? "bg-amber-500/20 text-amber-200 ring-2 ring-amber-400"
                  : "bg-amber-500/10 text-slate-300 ring-1 ring-amber-400/25 hover:bg-amber-500/15"
                : upper.includes("BOND")
                ? selected
                  ? "bg-blue-500/20 text-blue-200 ring-2 ring-blue-400"
                  : "bg-blue-500/10 text-slate-300 ring-1 ring-blue-400/25 hover:bg-blue-500/15"
                : selected
                ? "bg-teal-500/20 text-teal-200 ring-2 ring-teal-400"
                : "bg-teal-500/10 text-slate-300 ring-1 ring-teal-400/25 hover:bg-teal-500/15";

              return (
                <button
                  key={t}
                  type="button"
                  data-debit-card="true"
                  onClick={() => setType(t)}
                  className={`flex min-h-[60px] flex-col items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-center text-xs font-extrabold transition-all active:scale-95 ${accentClass}`}
                >
                  <TrendingUp size={16} strokeWidth={2.4} />
                  <span className="leading-tight">{t}</span>
                </button>
              );
            })}
          </div>

          {showTypeManager && (
            <div className="space-y-3 rounded-2xl bg-indigo-50/60 p-4 ring-1 ring-inset ring-indigo-100">
              <p className="text-xs font-extrabold text-indigo-900">
                Manage Investment Types
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newTypeName}
                  onChange={(e) => setNewTypeName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleCreateType();
                    }
                  }}
                  placeholder="e.g. Mutual Fund, PPF, Crypto..."
                  className="min-h-[42px] flex-1 rounded-xl bg-white px-3.5 py-2 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-indigo-200 focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  type="button"
                  disabled={typeBusy || !newTypeName.trim()}
                  onClick={handleCreateType}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {investmentTypes.map((opt) => (
                  <span
                    key={opt._id}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 ring-1 ring-slate-200"
                  >
                    {opt.name}
                    <button
                      type="button"
                      disabled={typeBusy}
                      onClick={() => handleRemoveType(opt)}
                      className="rounded p-0.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                      title={`Delete ${opt.name}`}
                    >
                      <X size={12} strokeWidth={2.5} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION 2: MATURITY, CURRENT VALUE & DESCRIPTION */}
      <div className="space-y-4 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/80 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <FileText size={14} strokeWidth={2.5} />
            </div>
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              {isFD
                ? "Fixed Deposit Maturity & Description"
                : "Maturity, Valuation & Description"}
            </h3>
          </div>
          {isFD && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold text-amber-700 ring-1 ring-amber-200">
              End Date &amp; End Amount required
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              End Date{" "}
              {isFD ? (
                <span className="text-rose-500">*</span>
              ) : (
                <span className="font-semibold lowercase tracking-normal text-slate-400">
                  (optional)
                </span>
              )}
            </label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                required={isFD}
                value={endDate}
                onChange={(e) => {
                  const val = e.target.value;
                  setEndDate(val);
                  if (!val) {
                    setIsActive(true);
                  } else {
                    const now = new Date();
                    const todayMid = new Date(
                      now.getFullYear(),
                      now.getMonth(),
                      now.getDate()
                    ).getTime();
                    const endMid = new Date(`${val}T00:00:00`).getTime();
                    if (!isNaN(endMid)) {
                      setIsActive(todayMid <= endMid);
                    }
                  }
                }}
                className="min-h-[48px] w-full rounded-xl bg-white py-3 pl-10 pr-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:ring-2 focus:ring-indigo-500 sm:text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              End Amount{" "}
              {isFD ? (
                <span className="text-rose-500">*</span>
              ) : (
                <span className="font-semibold lowercase tracking-normal text-slate-400">
                  (optional)
                </span>
              )}
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                required={isFD}
                min="0"
                step="0.01"
                value={endAmount}
                onChange={(e) => setEndAmount(e.target.value)}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                placeholder={isFD ? "Maturity amount" : "Final redeemed amount"}
                className="min-h-[48px] w-full rounded-xl bg-white py-3 pl-8 pr-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:ring-2 focus:ring-indigo-500 sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          </div>
        </div>

        {/* CURRENT VALUE INPUT FOR STOCKS & GOLD */}
        {isMarketAsset && (
          <div className="space-y-2 rounded-2xl bg-indigo-50/60 p-4 ring-1 ring-inset ring-indigo-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                Current Value ({type})
              </label>
              {currentValue.trim() !== "" && (
                <span
                  className={`rounded-lg px-2.5 py-0.5 text-xs font-extrabold ${
                    Number(currentValue) + netInterest - netInvested >= 0
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-rose-100 text-rose-700"
                  }`}
                >
                  {isActive ? "Unrealized" : "Realized"}:{" "}
                  {formatINR(
                    Number(currentValue) + netInterest - netInvested,
                    true
                  )}
                </span>
              )}
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={currentValue}
                onChange={(e) => setCurrentValue(e.target.value)}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                placeholder={`Current market value of your ${type.toLowerCase()}`}
                className="min-h-[48px] w-full rounded-xl bg-white py-3 pl-8 pr-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-indigo-200 transition focus:ring-2 focus:ring-indigo-500 sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          </div>
        )}

        {/* FIXED DEPOSIT DAILY INTEREST TOGGLE */}
        {isFD && (
          <div className="flex flex-col gap-3 rounded-2xl bg-indigo-50/60 p-4 ring-1 ring-inset ring-indigo-100 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-0.5">
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
                <Clock size={13} strokeWidth={2.5} />
                Auto Fixed Deposit Per-Day Return
              </p>
              <p className="text-[11px] font-medium text-slate-600">
                {fdPreviewTotalDays > 0
                  ? `${formatINR(fdPreviewPerDay)}/day across ${fdPreviewTotalDays} days`
                  : "Automatically accrues daily return from Start Date to End Date."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoFdInterest((prev) => !prev)}
              className={`min-h-[40px] shrink-0 rounded-xl px-4 py-2 text-xs font-extrabold transition active:scale-95 ${
                autoFdInterest
                  ? "bg-indigo-600 text-white shadow-sm hover:bg-indigo-700"
                  : "bg-slate-200 text-slate-700 hover:bg-slate-300"
              }`}
            >
              {autoFdInterest ? "Enabled · Disable" : "Disabled · Enable"}
            </button>
          </div>
        )}

        {/* Description */}
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
            Description{" "}
            <span className="font-semibold lowercase tracking-normal text-slate-400">
              (optional)
            </span>
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            placeholder="Broker, bank branch, interest rate, folio number, or notes..."
            className="w-full resize-none rounded-xl bg-white px-4 py-3 text-base font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:ring-2 focus:ring-indigo-500 sm:text-sm placeholder:font-medium placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* SECTION 3: SUB-INVESTMENTS */}
      <div className="space-y-3 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/80 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100">
              <Layers size={14} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Sub-Investments
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Positive to add, negative (e.g. -2000) to withdraw.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => addEntryRow("sub")}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-1.5 text-xs font-extrabold text-indigo-600 ring-1 ring-indigo-200/70 transition hover:bg-indigo-100 active:scale-95"
          >
            <Plus size={14} strokeWidth={2.5} />
            Add Row
          </button>
        </div>

        {subInvestments.length === 0 ? (
          <p className="rounded-xl bg-white px-4 py-3 text-xs font-medium text-slate-400 ring-1 ring-slate-200/60">
            No sub-investments added yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {subInvestments.map((row) => (
              <div
                key={row._id}
                className={`flex flex-col gap-2.5 rounded-xl p-3 ring-1 transition sm:flex-row sm:items-center ${
                  row.isDone
                    ? "bg-white ring-slate-200/80"
                    : "bg-amber-50/70 ring-amber-200"
                }`}
              >
                <div className="grid flex-1 grid-cols-2 gap-2.5">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      value={row.amount}
                      onChange={(e) =>
                        updateEntryRow("sub", row._id, {
                          amount: e.target.value,
                        })
                      }
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      placeholder="Amount"
                      className="min-h-[44px] w-full rounded-xl bg-slate-50 py-2 pl-7 pr-2.5 text-base font-bold text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </div>
                  <input
                    type="date"
                    value={row.date}
                    onChange={(e) =>
                      updateEntryRow("sub", row._id, { date: e.target.value })
                    }
                    className="min-h-[44px] w-full rounded-xl bg-slate-50 px-3 py-2 text-base font-bold text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 sm:text-sm"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      updateEntryRow("sub", row._id, { isDone: !row.isDone })
                    }
                    className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95 sm:flex-none ${
                      row.isDone
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                    }`}
                  >
                    {row.isDone ? (
                      <>
                        <CheckCircle2 size={13} />
                        Done
                      </>
                    ) : (
                      <>
                        <CircleDashed size={13} />
                        Not Done
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntryRow("sub", row._id)}
                    className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                    title="Remove row"
                  >
                    <Trash2 size={15} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 4: INTEREST / PROFIT & LOSS ENTRIES */}
      <div className="space-y-3 rounded-2xl bg-slate-50/80 p-4 ring-1 ring-slate-200/80 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <TrendingUp size={14} strokeWidth={2.5} />
            </div>
            <div>
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                Interest / Profit &amp; Loss
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Positive for profit/interest, negative (e.g. -500) for loss.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => addEntryRow("interest")}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-xs font-extrabold text-emerald-700 ring-1 ring-emerald-200/70 transition hover:bg-emerald-100 active:scale-95"
          >
            <Plus size={14} strokeWidth={2.5} />
            Add Row
          </button>
        </div>

        {interests.length === 0 ? (
          <p className="rounded-xl bg-white px-4 py-3 text-xs font-medium text-slate-400 ring-1 ring-slate-200/60">
            No profit or interest entries added yet.
          </p>
        ) : (
          <div className="space-y-2.5">
            {interests.map((row) => (
              <div
                key={row._id}
                className={`flex flex-col gap-2.5 rounded-xl p-3 ring-1 transition sm:flex-row sm:items-center ${
                  row.isDone
                    ? "bg-white ring-slate-200/80"
                    : "bg-amber-50/70 ring-amber-200"
                }`}
              >
                <div className="grid flex-1 grid-cols-2 gap-2.5">
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                      ₹
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      value={row.amount}
                      onChange={(e) =>
                        updateEntryRow("interest", row._id, {
                          amount: e.target.value,
                        })
                      }
                      onWheel={(e) => (e.target as HTMLInputElement).blur()}
                      placeholder="Amount"
                      className="min-h-[44px] w-full rounded-xl bg-slate-50 py-2 pl-7 pr-2.5 text-base font-bold text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 sm:text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    />
                  </div>
                  <input
                    type="date"
                    value={row.date}
                    onChange={(e) =>
                      updateEntryRow("interest", row._id, {
                        date: e.target.value,
                      })
                    }
                    className="min-h-[44px] w-full rounded-xl bg-slate-50 px-3 py-2 text-base font-bold text-slate-900 outline-none ring-1 ring-slate-200 focus:ring-2 focus:ring-indigo-500 sm:text-sm"
                  />
                </div>

                <div className="flex items-center justify-between gap-2 sm:justify-end">
                  <button
                    type="button"
                    onClick={() =>
                      updateEntryRow("interest", row._id, {
                        isDone: !row.isDone,
                      })
                    }
                    className={`inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition active:scale-95 sm:flex-none ${
                      row.isDone
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-amber-100 text-amber-800 hover:bg-amber-200"
                    }`}
                  >
                    {row.isDone ? (
                      <>
                        <CheckCircle2 size={13} />
                        Done
                      </>
                    ) : (
                      <>
                        <CircleDashed size={13} />
                        Not Done
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeEntryRow("interest", row._id)}
                    className="flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                    title="Remove row"
                  >
                    <Trash2 size={15} strokeWidth={2.5} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* STICKY-FEEL FORM SUBMIT BAR */}
      <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="min-h-[48px] w-full rounded-2xl bg-slate-100 px-6 text-sm font-extrabold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:w-auto"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] w-full rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-500 to-blue-600 px-8 text-sm font-extrabold text-white shadow-lg shadow-teal-500/25 transition hover:from-emerald-400 hover:via-teal-400 hover:to-blue-500 active:scale-[0.98] disabled:opacity-50 sm:w-auto"
        >
          {saving
            ? "Saving..."
            : submitLabel || (initialData ? "Save Changes" : "Add Investment")}
        </button>
      </div>
    </form>
  );
}
