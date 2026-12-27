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
  initialData?: Investment | null;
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

  // All Done interest/profit entries are added directly
  const netInterest = interests.reduce((sum, item) => {
    if (!item.isDone) return sum;
    return sum + (Number(item.amount) || 0);
  }, 0);

  const pendingSubCount = subInvestments.filter((s) => !s.isDone).length;
  const pendingIntCount = interests.filter((i) => !i.isDone).length;

  // Live FD daily interest preview
  let fdPreviewPerDay = 0;
  let fdPreviewTotalDays = 0;
  if (isFD && startDate && endDate && endAmount.trim() !== "") {
    const s = new Date(`${startDate}T00:00:00`).getTime();
    const e = new Date(`${endDate}T00:00:00`).getTime();
    if (!isNaN(s) && !isNaN(e) && e >= s) {
      fdPreviewTotalDays = Math.max(1, Math.round((e - s) / (1000 * 60 * 60 * 24)));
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

    if (!name.trim() || !startDate || !amount || Number(amount) <= 0 || !type.trim()) {
      alert("Please fill in Investment Name, Start Date, Amount (> 0), and Type.");
      return;
    }

    if (isFD && (!endDate || endAmount.trim() === "")) {
      alert("For Fixed Deposit investments, End Date and End Amount are compulsory.");
      return;
    }

    const validSubs = subInvestments
      .filter((s) => !isNaN(Number(s.amount)) && Number(s.amount) !== 0 && s.date)
      .map((s) => ({
        _id: s._id,
        operation: "add" as EntryOperation,
        amount: Number(s.amount),
        date: new Date(`${s.date}T12:00:00`).toISOString(),
        isDone: s.isDone,
      }));

    const validInterests = interests
      .filter((i) => !isNaN(Number(i.amount)) && Number(i.amount) !== 0 && i.date)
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
    <form onSubmit={handleFormSubmit} className="space-y-6">
      {/* LIVE SUMMARY + MANUAL ACTIVE / INACTIVE SWITCHER */}
      <div className="grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200/80 sm:grid-cols-3 sm:items-center">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Net Invested (Done)
          </p>
          <p className="mt-0.5 text-base font-extrabold text-slate-900">
            {formatINR(netInvested)}
          </p>
          {pendingSubCount > 0 && (
            <p className="text-[10px] font-semibold text-amber-600">
              {pendingSubCount} not done yet
            </p>
          )}
        </div>
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Profit / Loss (Done)
          </p>
          <p
            className={`mt-0.5 text-base font-extrabold ${
              netInterest >= 0 ? "text-emerald-600" : "text-rose-600"
            }`}
          >
            {formatINR(netInterest, true)}
          </p>
          {pendingIntCount > 0 && (
            <p className="text-[10px] font-semibold text-amber-600">
              {pendingIntCount} not done yet
            </p>
          )}
        </div>
        <div className="col-span-2 sm:col-span-1">
          <p className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            <Power size={10} />
            Investment Status
          </p>
          <div className="flex rounded-xl bg-slate-200/80 p-1">
            <button
              type="button"
              onClick={() => setIsActive(true)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all ${
                isActive
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Active
            </button>
            <button
              type="button"
              onClick={() => setIsActive(false)}
              className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-all ${
                !isActive
                  ? "bg-slate-800 text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Inactive
            </button>
          </div>
        </div>
      </div>

      {/* COMPULSORY FIELDS */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Required Details
          </h3>
          <span className="text-[11px] font-semibold text-rose-500">
            * Compulsory
          </span>
        </div>

        {/* Investment Name (Compulsory) */}
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
            Investment Name <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. SBI 3-Year Fixed Deposit, Nifty 50 Index SIP, Sovereign Gold Bond"
            className="w-full rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:font-medium placeholder:text-slate-400"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {/* Start Date */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Start Date <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-xl bg-slate-50 py-3 pl-10 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Initial Amount */}
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
              Amount <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                ₹
              </span>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onWheel={(e) => (e.target as HTMLInputElement).blur()}
                placeholder="0.00"
                className="w-full rounded-xl bg-slate-50 py-3 pl-8 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          </div>

          {/* Type + Manage Types toggle */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                Type <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={() => setShowTypeManager((prev) => !prev)}
                className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-700"
              >
                <Settings2 size={12} />
                {showTypeManager ? "Done" : "Add / Delete Types"}
              </button>
            </div>
            <select
              required
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="w-full rounded-xl bg-slate-50 px-3.5 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500"
            >
              <option value="" disabled>
                Select type
              </option>
              {availableTypeNames.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* MANAGE INVESTMENT TYPES PANEL */}
        {showTypeManager && (
          <div className="space-y-3 rounded-2xl bg-indigo-50/50 p-4 ring-1 ring-inset ring-indigo-100">
            <p className="text-xs font-bold text-indigo-900">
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
                className="flex-1 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-slate-900 outline-none ring-1 ring-inset ring-indigo-200 focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={typeBusy || !newTypeName.trim()}
                onClick={handleCreateType}
                className="flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:opacity-50"
              >
                <Plus size={14} strokeWidth={2.5} />
                Add
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {investmentTypes.map((opt) => (
                <span
                  key={opt._id}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-slate-700 shadow-xs ring-1 ring-slate-200"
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

      {/* END DATE, END AMOUNT & DESCRIPTION (COMPULSORY FOR FD) */}
      <div className="space-y-4 border-t border-slate-100 pt-5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
            {isFD ? "Fixed Deposit Maturity Details & Description" : "Optional Details"}
          </h3>
          {isFD && (
            <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 ring-1 ring-amber-200">
              End Date &amp; End Amount required for Fixed Deposit
            </span>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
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
                    const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
                    const endMid = new Date(`${val}T00:00:00`).getTime();
                    if (!isNaN(endMid)) {
                      setIsActive(todayMid <= endMid);
                    }
                  }
                }}
                className="w-full rounded-xl bg-slate-50 py-3 pl-10 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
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
                placeholder={isFD ? "Maturity amount (required)" : "Final matured / redeemed amount"}
                className="w-full rounded-xl bg-slate-50 py-3 pl-8 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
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
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {isActive ? "Unrealized" : "Realized"} Return:{" "}
                  {formatINR(Number(currentValue) + netInterest - netInvested, true)}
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
                placeholder="Enter current market value"
                className="w-full rounded-xl bg-white py-3 pl-8 pr-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-indigo-200 transition focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
          </div>
        )}

        {/* FD AUTO DAILY INTEREST SWITCH */}
        {isFD && (
          <div className="flex flex-col gap-3 rounded-2xl bg-indigo-50/60 p-4 ring-1 ring-inset ring-indigo-100 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
                <Clock size={14} strokeWidth={2.5} />
                Auto Fixed Deposit Daily Realized Return
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-indigo-700/80">
                {fdPreviewTotalDays > 0
                  ? `Estimated ${formatINR(fdPreviewPerDay)}/day across ${fdPreviewTotalDays} days`
                  : "Automatically calculates accrued daily return from Start Date to End Date."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAutoFdInterest((prev) => !prev)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition ${
                autoFdInterest
                  ? "bg-indigo-600 text-white hover:bg-indigo-700"
                  : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
              }`}
            >
              {autoFdInterest ? "Enabled (Disable)" : "Disabled (Enable)"}
            </button>
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-500">
            Description{" "}
            <span className="font-semibold lowercase tracking-normal text-slate-400">
              (optional)
            </span>
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Add extra notes, bank/broker details, interest rate..."
            className="w-full resize-none rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 transition focus:bg-white focus:ring-2 focus:ring-indigo-500 placeholder:font-medium placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* SUB-INVESTMENTS SECTION */}
      <div className="space-y-3 border-t border-slate-100 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers size={15} className="text-indigo-600" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Sub-Investments ({subInvestments.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => addEntryRow("sub")}
            className="flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Plus size={14} strokeWidth={2.5} />
            Add Sub-Investment
          </button>
        </div>

        {subInvestments.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500">
            No sub-investments added. Only entries marked <strong>Done</strong> are
            counted in Net Invested.
          </p>
        ) : (
          <div className="space-y-2.5">
            {subInvestments.map((row) => (
              <SubInvestmentRow
                key={row._id}
                row={row}
                onChange={(patch) => updateEntryRow("sub", row._id, patch)}
                onRemove={() => removeEntryRow("sub", row._id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* INTEREST / PROFIT & LOSS SECTION (ADD-ONLY, NO ADD/SUB TOGGLE) */}
      <div className="space-y-3 border-t border-slate-100 pt-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <TrendingUp size={15} className="text-emerald-600" />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              Interest / Profit &amp; Loss Entries ({interests.length})
            </h3>
          </div>
          <button
            type="button"
            onClick={() => addEntryRow("interest")}
            className="flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100"
          >
            <Plus size={14} strokeWidth={2.5} />
            Add Profit / Loss
          </button>
        </div>

        {interests.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs font-medium text-slate-500">
            No profit/loss entries yet. Every <strong>Done</strong> entry is added
            to Total Realized Profit (enter negative value like <code>-500</code> for
            a loss).
          </p>
        ) : (
          <div className="space-y-2.5">
            {interests.map((row) => (
              <InterestEntryRow
                key={row._id}
                row={row}
                onChange={(patch) => updateEntryRow("interest", row._id, patch)}
                onRemove={() => removeEntryRow("interest", row._id)}
              />
            ))}
          </div>
        )}
      </div>

      {/* SUBMIT / CANCEL */}
      <div className="flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row-reverse">
        <button
          type="submit"
          disabled={saving}
          className="min-h-[48px] w-full rounded-xl bg-slate-900 px-6 text-sm font-bold text-white shadow-md transition hover:bg-slate-800 active:scale-95 disabled:opacity-50 sm:w-auto"
        >
          {saving
            ? "Saving..."
            : initialData
            ? "Save Changes"
            : "Add Investment"}
        </button>
        {onCancel && (
          <button
            type="button"
            disabled={saving}
            onClick={onCancel}
            className="min-h-[48px] w-full rounded-xl bg-slate-100 px-6 text-sm font-bold text-slate-700 transition hover:bg-slate-200 disabled:opacity-50 sm:w-auto"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function SubInvestmentRow({
  row,
  onChange,
  onRemove,
}: {
  row: DraftEntry;
  onChange: (patch: Partial<DraftEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-2 rounded-xl p-3 ring-1 ring-inset transition sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center ${
        row.isDone
          ? "bg-slate-50 ring-slate-200"
          : "bg-amber-50/60 ring-amber-200"
      }`}
    >
      {/* Amount (positive to add, negative to withdraw) */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
          ₹
        </span>
        <input
          type="number"
          required
          step="any"
          value={row.amount}
          onChange={(e) => onChange({ amount: e.target.value })}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
          placeholder="Amount (+ add / - withdraw)"
          className="w-full rounded-lg bg-white py-2 pl-7 pr-3 text-xs font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
      </div>

      {/* Date */}
      <input
        type="date"
        required
        value={row.date}
        onChange={(e) => onChange({ date: e.target.value })}
        className="w-full rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-indigo-500"
      />

      {/* Done / Not Done Toggle */}
      <button
        type="button"
        onClick={() => onChange({ isDone: !row.isDone })}
        title={
          row.isDone
            ? "Counted in totals — click to mark Not Done"
            : "Excluded from totals — click to mark Done"
        }
        className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition active:scale-95 ${
          row.isDone
            ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-200"
            : "bg-amber-100 text-amber-800 ring-1 ring-amber-300 hover:bg-amber-200"
        }`}
      >
        {row.isDone ? (
          <>
            <CheckCircle2 size={13} strokeWidth={2.5} />
            Done
          </>
        ) : (
          <>
            <CircleDashed size={13} strokeWidth={2.5} />
            Not Done
          </>
        )}
      </button>

      {/* Delete row */}
      <button
        type="button"
        onClick={onRemove}
        className="flex items-center justify-center rounded-lg bg-white p-2 text-slate-400 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200"
        title="Remove entry"
      >
        <Trash2 size={14} strokeWidth={2.5} />
      </button>
    </div>
  );
}

function InterestEntryRow({
  row,
  onChange,
  onRemove,
}: {
  row: DraftEntry;
  onChange: (patch: Partial<DraftEntry>) => void;
  onRemove: () => void;
}) {
  return (
    <div
      className={`grid grid-cols-1 gap-2 rounded-xl p-3 ring-1 ring-inset transition sm:grid-cols-[1fr_1fr_auto_auto] sm:items-center ${
        row.isDone
          ? "bg-slate-50 ring-slate-200"
          : "bg-amber-50/60 ring-amber-200"
      }`}
    >
      {/* Amount (positive for profit, negative for loss — added directly) */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
          ₹
        </span>
        <input
          type="number"
          required
          step="any"
          value={row.amount}
          onChange={(e) => onChange({ amount: e.target.value })}
          onWheel={(e) => (e.target as HTMLInputElement).blur()}
          placeholder="Amount (+ profit / - loss)"
          className="w-full rounded-lg bg-white py-2 pl-7 pr-3 text-xs font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-indigo-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
        />
      </div>

      {/* Date */}
      <input
        type="date"
        required
        value={row.date}
        onChange={(e) => onChange({ date: e.target.value })}
        className="w-full rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-900 outline-none ring-1 ring-inset ring-slate-200 focus:ring-2 focus:ring-indigo-500"
      />

      {/* Done / Not Done Toggle */}
      <button
        type="button"
        onClick={() => onChange({ isDone: !row.isDone })}
        title={
          row.isDone
            ? "Counted in totals — click to mark Not Done"
            : "Excluded from totals — click to mark Done"
        }
        className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-bold transition active:scale-95 ${
          row.isDone
            ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200 hover:bg-emerald-200"
            : "bg-amber-100 text-amber-800 ring-1 ring-amber-300 hover:bg-amber-200"
        }`}
      >
        {row.isDone ? (
          <>
            <CheckCircle2 size={13} strokeWidth={2.5} />
            Done
          </>
        ) : (
          <>
            <CircleDashed size={13} strokeWidth={2.5} />
            Not Done
          </>
        )}
      </button>

      {/* Delete row */}
      <button
        type="button"
        onClick={onRemove}
        className="flex items-center justify-center rounded-lg bg-white p-2 text-slate-400 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200"
        title="Remove entry"
      >
        <Trash2 size={14} strokeWidth={2.5} />
      </button>
    </div>
  );
}
