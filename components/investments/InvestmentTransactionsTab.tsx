"use client";

import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Pencil,
  Trash2,
  Search,
  Layers,
  ReceiptText,
  Plus,
  Power,
  X,
  Clock,
  RefreshCw,
  Copy,
} from "lucide-react";
import {
  Investment,
  InvestmentTypeOption,
  SortField,
  SortDirection,
  isInvestmentActive,
  isMarketAssetType,
  isUnrealizedReturn,
  formatInvestmentType,
  getNetInvested,
  getNetInterest,
  getFdDailyInterestInfo,
  getInvestmentProfit,
  formatINR,
  formatDateShort,
} from "./types";

interface InvestmentTransactionsTabProps {
  investments: Investment[];
  investmentTypes: InvestmentTypeOption[];
  togglingId: string | null;
  onToggleStatus: (inv: Investment) => Promise<void>;
  onToggleFdInterest: (inv: Investment) => Promise<void>;
  onEdit: (inv: Investment) => void;
  onReinvest: (inv: Investment) => void;
  onCopy: (inv: Investment) => void;
  onDelete: (id: string) => void;
  onGoToAdd: () => void;
}

const SORT_OPTIONS: { value: SortField; label: string }[] = [
  { value: "name", label: "Name" },
  { value: "startDate", label: "Start Date" },
  { value: "endDate", label: "End Date" },
  { value: "type", label: "Type" },
  { value: "amount", label: "Initial Amount" },
  { value: "netInvested", label: "Net Invested" },
  { value: "interest", label: "Interest Entries" },
  { value: "endAmount", label: "End Amount" },
  { value: "profit", label: "Realized Return" },
  { value: "status", label: "Status" },
  { value: "description", label: "Description" },
];

export default function InvestmentTransactionsTab({
  investments,
  investmentTypes,
  togglingId,
  onToggleStatus,
  onToggleFdInterest,
  onEdit,
  onReinvest,
  onCopy,
  onDelete,
  onGoToAdd,
}: InvestmentTransactionsTabProps) {
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedNameQuery, setAppliedNameQuery] = useState<string>("");
  const [sortField, setSortField] = useState<SortField>("startDate");
  const [sortDir, setSortDir] = useState<SortDirection>("desc");

  function handleSearchSubmit(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setAppliedNameQuery(searchInput.trim());
  }

  function handleClearSearch() {
    setSearchInput("");
    setAppliedNameQuery("");
  }

  function handleColumnSort(field: SortField) {
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir("desc");
    }
  }

  const allTypeNames = useMemo(() => {
    const set = new Set<string>(investmentTypes.map((t) => t.name));
    investments.forEach((inv) => {
      if (inv.type) set.add(inv.type);
    });
    return ["All", ...Array.from(set)];
  }, [investmentTypes, investments]);

  const filteredAndSorted = useMemo(() => {
    const q = appliedNameQuery.toLowerCase();

    const filtered = investments.filter((inv) => {
      const active = isInvestmentActive(inv);
      if (statusFilter === "active" && !active) return false;
      if (statusFilter === "inactive" && active) return false;
      if (typeFilter !== "All" && inv.type !== typeFilter) return false;
      if (q) {
        const invName = (inv.name || "").toLowerCase();
        if (!invName.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;

      switch (sortField) {
        case "name":
          cmp = (a.name || "").localeCompare(b.name || "");
          break;
        case "startDate":
          cmp = new Date(a.startDate).getTime() - new Date(b.startDate).getTime();
          break;
        case "endDate": {
          const aTime = a.endDate ? new Date(a.endDate).getTime() : -Infinity;
          const bTime = b.endDate ? new Date(b.endDate).getTime() : -Infinity;
          cmp = aTime - bTime;
          break;
        }
        case "type":
          cmp = (a.type || "").localeCompare(b.type || "");
          break;
        case "amount":
          cmp = (Number(a.amount) || 0) - (Number(b.amount) || 0);
          break;
        case "netInvested":
          cmp = getNetInvested(a) - getNetInvested(b);
          break;
        case "interest":
          cmp = getNetInterest(a) - getNetInterest(b);
          break;
        case "endAmount": {
          const aEnd = a.endAmount !== null && a.endAmount !== undefined ? Number(a.endAmount) : -Infinity;
          const bEnd = b.endAmount !== null && b.endAmount !== undefined ? Number(b.endAmount) : -Infinity;
          cmp = aEnd - bEnd;
          break;
        }
        case "profit":
          cmp = getInvestmentProfit(a) - getInvestmentProfit(b);
          break;
        case "status": {
          const aStatus = isInvestmentActive(a) ? 1 : 0;
          const bStatus = isInvestmentActive(b) ? 1 : 0;
          cmp = aStatus - bStatus;
          break;
        }
        case "description":
          cmp = (a.description || "").localeCompare(b.description || "");
          break;
      }

      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [investments, statusFilter, typeFilter, appliedNameQuery, sortField, sortDir]);

  function renderSortIcon(field: SortField) {
    if (sortField !== field) {
      return <ArrowUpDown size={13} className="text-slate-300" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp size={13} className="text-indigo-600" />
    ) : (
      <ArrowDown size={13} className="text-indigo-600" />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-900/5">
      {/* TOOLBAR */}
      <div className="space-y-4 border-b border-slate-100 bg-slate-50/50 p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200">
              <ReceiptText size={16} strokeWidth={2.5} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Investment Transactions
              </h2>
              <p className="text-xs font-medium text-slate-500">
                Showing {filteredAndSorted.length} of {investments.length} investments
                {appliedNameQuery ? ` matching "${appliedNameQuery}"` : ""}
              </p>
            </div>
          </div>

          {/* STATUS FILTER PILLS */}
          <div className="inline-flex rounded-xl bg-slate-200/70 p-1">
            {(["all", "active", "inactive"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize transition-all ${
                  statusFilter === st
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* NAME SEARCH + EXPLICIT SEARCH BUTTON */}
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                if (e.target.value === "") setAppliedNameQuery("");
              }}
              placeholder="Search investment by name..."
              className="w-full rounded-xl bg-white py-2.5 pl-10 pr-9 text-xs font-semibold text-slate-900 ring-1 ring-inset ring-slate-200 outline-none transition focus:ring-2 focus:ring-indigo-500 placeholder:text-slate-400"
            />
            {searchInput && (
              <button
                type="button"
                onClick={handleClearSearch}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                title="Clear search"
              >
                <X size={13} strokeWidth={2.5} />
              </button>
            )}
          </div>
          <button
            type="submit"
            className="flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800 active:scale-[0.98]"
          >
            <Search size={14} strokeWidth={2.5} />
            Search
          </button>
        </form>

        {/* TYPE FILTER & SORT CONTROLS */}
        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-inset ring-slate-200 outline-none transition focus:ring-2 focus:ring-indigo-500"
          >
            {allTypeNames.map((t) => (
              <option key={t} value={t}>
                {t === "All" ? "All Investment Types" : t}
              </option>
            ))}
          </select>

          <select
            value={sortField}
            onChange={(e) => setSortField(e.target.value as SortField)}
            className="w-full rounded-xl bg-white px-3.5 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-inset ring-slate-200 outline-none transition focus:ring-2 focus:ring-indigo-500"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                Sort by: {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setSortDir((prev) => (prev === "asc" ? "desc" : "asc"))}
            className="flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-800 ring-1 ring-inset ring-slate-200 transition hover:bg-slate-50 active:scale-[0.98]"
          >
            {sortDir === "asc" ? (
              <>
                <ArrowUp size={14} className="text-indigo-600" />
                Ascending (Low → High)
              </>
            ) : (
              <>
                <ArrowDown size={14} className="text-indigo-600" />
                Descending (High → Low)
              </>
            )}
          </button>
        </div>
      </div>

      {/* EMPTY STATE */}
      {filteredAndSorted.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-50 text-slate-300 ring-1 ring-inset ring-slate-100">
            <ReceiptText size={28} strokeWidth={2} />
          </div>
          <p className="mt-4 text-base font-bold text-slate-900">
            No matching investments
          </p>
          <p className="mt-1 max-w-sm text-sm font-medium text-slate-500">
            Try adjusting your name search or filters, or add a new investment.
          </p>
          <button
            onClick={onGoToAdd}
            className="mt-6 flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-slate-800"
          >
            <Plus size={16} strokeWidth={2.5} />
            Add New Investment
          </button>
        </div>
      ) : (
        <>
          {/* DESKTOP SORTABLE TABLE */}
          <div className="hidden overflow-x-auto lg:block">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("name")}
                      className="flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Name &amp; Type {renderSortIcon("name")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("startDate")}
                      className="flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Start Date {renderSortIcon("startDate")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("amount")}
                      className="ml-auto flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Initial {renderSortIcon("amount")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("netInvested")}
                      className="ml-auto flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Net Invested {renderSortIcon("netInvested")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("interest")}
                      className="ml-auto flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Interest / Profit {renderSortIcon("interest")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("endDate")}
                      className="flex items-center gap-1.5 hover:text-slate-900"
                    >
                      End Date {renderSortIcon("endDate")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("endAmount")}
                      className="ml-auto flex items-center gap-1.5 hover:text-slate-900"
                    >
                      End / Current {renderSortIcon("endAmount")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("profit")}
                      className="ml-auto flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Return {renderSortIcon("profit")}
                    </button>
                  </th>
                  <th className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleColumnSort("status")}
                      className="flex items-center gap-1.5 hover:text-slate-900"
                    >
                      Status {renderSortIcon("status")}
                    </button>
                  </th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAndSorted.map((inv) => {
                  const active = isInvestmentActive(inv);
                  const netInvested = getNetInvested(inv);
                  const netInterest = getNetInterest(inv);
                  const fdInfo = getFdDailyInterestInfo(inv);
                  const profit = getInvestmentProfit(inv);
                  const isToggling = togglingId === inv._id;

                  return (
                    <tr
                      key={inv._id}
                      className="group transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-5 py-4">
                        <p className="font-extrabold text-slate-900">
                          {inv.name || `${formatInvestmentType(inv.type)} Investment`}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                            {inv.type}
                          </span>
                          {(inv.subInvestments?.length > 0 ||
                            inv.interests?.length > 0) && (
                            <span
                              className="flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600"
                              title="Sub-investments / Interest entries"
                            >
                              <Layers size={10} />
                              {inv.subInvestments?.length || 0} /{" "}
                              {inv.interests?.length || 0}
                            </span>
                          )}
                          {fdInfo.eligible && (
                            <button
                              type="button"
                              disabled={isToggling}
                              onClick={() => onToggleFdInterest(inv)}
                              title="Toggle Fixed Deposit Daily Accrued Interest"
                              className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold transition ${
                                fdInfo.enabled
                                  ? "bg-indigo-100 text-indigo-700 hover:bg-indigo-200"
                                  : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                              }`}
                            >
                              <Clock size={10} />
                              Fixed Deposit Daily: {fdInfo.enabled ? "ON" : "OFF"}
                            </button>
                          )}
                        </div>
                        {inv.description && (
                          <p className="mt-1 max-w-[220px] truncate text-xs font-medium text-slate-500">
                            {inv.description}
                          </p>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-slate-700">
                        {formatDateShort(inv.startDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-slate-600">
                        {formatINR(inv.amount)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-bold text-slate-900">
                        {formatINR(netInvested)}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-4 text-right font-bold ${
                          netInterest >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {formatINR(netInterest, true)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-xs font-semibold text-slate-500">
                        {formatDateShort(inv.endDate)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-right font-semibold text-slate-700">
                        {isMarketAssetType(inv.type) && active
                          ? inv.currentValue !== null && inv.currentValue !== undefined
                            ? formatINR(inv.currentValue)
                            : "—"
                          : inv.endAmount !== null && inv.endAmount !== undefined
                          ? formatINR(inv.endAmount)
                          : inv.currentValue !== null && inv.currentValue !== undefined
                          ? formatINR(inv.currentValue)
                          : "—"}
                      </td>
                      <td
                        className={`whitespace-nowrap px-4 py-4 text-right font-extrabold ${
                          profit >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        <div>{formatINR(profit, true)}</div>
                        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {isUnrealizedReturn(inv) ? "Unrealized" : "Realized"}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => onToggleStatus(inv)}
                          title={
                            active
                              ? "Click to mark Inactive"
                              : "Click to mark Active"
                          }
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold transition active:scale-95 disabled:opacity-50 ${
                            active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200 hover:bg-emerald-100"
                              : "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200 hover:bg-slate-200"
                          }`}
                        >
                          <Power size={11} strokeWidth={2.5} />
                          {isToggling ? "..." : active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {active ? (
                            <button
                              type="button"
                              onClick={() => onCopy(inv)}
                              className="rounded-xl bg-white p-2 text-indigo-600 ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:ring-indigo-200"
                              title="Copy Investment"
                              aria-label="Copy Investment"
                            >
                              <Copy size={15} strokeWidth={2.5} />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onReinvest(inv)}
                              className="rounded-xl bg-white p-2 text-emerald-600 ring-1 ring-slate-200 transition hover:bg-emerald-50 hover:ring-emerald-200"
                              title="Reinvest (End Amount → Start Amount, End Date → Start Date)"
                              aria-label="Reinvest"
                            >
                              <RefreshCw size={15} strokeWidth={2.5} />
                            </button>
                          )}
                          <button
                            onClick={() => onEdit(inv)}
                            className="rounded-xl bg-white p-2 text-slate-500 ring-1 ring-slate-200 transition hover:bg-indigo-50 hover:text-indigo-600 hover:ring-indigo-200"
                            title="Edit Investment"
                          >
                            <Pencil size={15} strokeWidth={2.5} />
                          </button>
                          <button
                            onClick={() => onDelete(inv._id)}
                            className="rounded-xl bg-white p-2 text-slate-500 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 hover:ring-rose-200"
                            title="Delete Investment"
                          >
                            <Trash2 size={15} strokeWidth={2.5} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* MOBILE / TABLET CARD LIST */}
          <div className="divide-y divide-slate-100 lg:hidden">
            {filteredAndSorted.map((inv) => {
              const active = isInvestmentActive(inv);
              const netInvested = getNetInvested(inv);
              const netInterest = getNetInterest(inv);
              const fdInfo = getFdDailyInterestInfo(inv);
              const profit = getInvestmentProfit(inv);
              const isToggling = togglingId === inv._id;

              return (
                <div key={inv._id} className="space-y-3 p-4 sm:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-slate-900">
                        {inv.name || `${formatInvestmentType(inv.type)} Investment`}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                          {inv.type}
                        </span>
                        <button
                          type="button"
                          disabled={isToggling}
                          onClick={() => onToggleStatus(inv)}
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold transition active:scale-95 disabled:opacity-50 ${
                            active
                              ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                              : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                          }`}
                        >
                          <Power size={10} strokeWidth={2.5} />
                          {isToggling ? "..." : active ? "Active" : "Inactive"}
                        </button>
                        {fdInfo.eligible && (
                          <button
                            type="button"
                            disabled={isToggling}
                            onClick={() => onToggleFdInterest(inv)}
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              fdInfo.enabled
                                ? "bg-indigo-100 text-indigo-700"
                                : "bg-slate-100 text-slate-500"
                            }`}
                          >
                            <Clock size={10} />
                            Fixed Deposit Daily {fdInfo.enabled ? "ON" : "OFF"}
                          </button>
                        )}
                      </div>
                      {inv.description && (
                        <p className="mt-1 text-xs font-medium text-slate-500">
                          {inv.description}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 gap-1.5">
                      {active ? (
                        <button
                          type="button"
                          onClick={() => onCopy(inv)}
                          className="rounded-xl bg-slate-50 p-2 text-indigo-600 ring-1 ring-slate-200 hover:bg-indigo-50"
                          title="Copy Investment"
                          aria-label="Copy Investment"
                        >
                          <Copy size={15} strokeWidth={2.5} />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onReinvest(inv)}
                          className="rounded-xl bg-slate-50 p-2 text-emerald-600 ring-1 ring-slate-200 hover:bg-emerald-50"
                          title="Reinvest"
                          aria-label="Reinvest"
                        >
                          <RefreshCw size={15} strokeWidth={2.5} />
                        </button>
                      )}
                      <button
                        onClick={() => onEdit(inv)}
                        className="rounded-xl bg-slate-50 p-2 text-slate-600 ring-1 ring-slate-200 hover:bg-indigo-50 hover:text-indigo-600"
                        title="Edit"
                        aria-label="Edit"
                      >
                        <Pencil size={15} strokeWidth={2.5} />
                      </button>
                      <button
                        onClick={() => onDelete(inv._id)}
                        className="rounded-xl bg-slate-50 p-2 text-slate-600 ring-1 ring-slate-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Delete"
                        aria-label="Delete"
                      >
                        <Trash2 size={15} strokeWidth={2.5} />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Net Invested
                      </p>
                      <p className="mt-0.5 font-extrabold text-slate-900">
                        {formatINR(netInvested)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        Interest / Profit
                      </p>
                      <p
                        className={`mt-0.5 font-extrabold ${
                          netInterest >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {formatINR(netInterest, true)}
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold uppercase text-slate-400">
                        {isUnrealizedReturn(inv) ? "Unrealized" : "Realized"}
                      </p>
                      <p
                        className={`mt-0.5 font-extrabold ${
                          profit >= 0 ? "text-emerald-600" : "text-rose-600"
                        }`}
                      >
                        {formatINR(profit, true)}
                      </p>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
