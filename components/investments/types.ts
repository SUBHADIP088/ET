export type EntryOperation = "add" | "subtract";

export interface InvestmentEntry {
  _id: string;
  operation: EntryOperation;
  amount: number;
  date: string;
  isDone?: boolean;
}

export interface Investment {
  _id: string;
  name: string;
  startDate: string;
  amount: number;
  type: string;
  isActive?: boolean;
  autoFdInterest?: boolean;
  currentValue?: number | null;
  endDate?: string | null;
  endAmount?: number | null;
  description?: string;
  subInvestments: InvestmentEntry[];
  interests: InvestmentEntry[];
  createdAt?: string;
  updatedAt?: string;
}

export interface InvestmentTypeOption {
  _id: string;
  name: string;
}

export type SortField =
  | "name"
  | "startDate"
  | "endDate"
  | "type"
  | "amount"
  | "netInvested"
  | "interest"
  | "endAmount"
  | "profit"
  | "status"
  | "description";

export type SortDirection = "asc" | "desc";

export const DEFAULT_INVESTMENT_TYPES = [
  "Fixed Deposit",
  "Recurring Deposit",
  "Stocks",
  "Bond",
  "Gold",
];

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function formatInvestmentType(type?: string | null): string {
  const cleaned = (type || "").trim();
  const upper = cleaned.toUpperCase();
  if (upper === "FD") return "Fixed Deposit";
  if (upper === "RD") return "Recurring Deposit";
  return cleaned;
}

export function isFDType(type?: string | null): boolean {
  const upper = (type || "").trim().toUpperCase();
  return upper === "FD" || upper === "FIXED DEPOSIT";
}

export function isMarketAssetType(type?: string | null): boolean {
  const upper = (type || "").trim().toUpperCase();
  return upper === "STOCKS" || upper === "STOCK" || upper === "GOLD";
}

export function isEntryDone(entry: { isDone?: boolean }): boolean {
  return entry.isDone !== false;
}

export function getInterestSignedAmount(entry: {
  amount: number;
  operation?: EntryOperation;
}): number {
  const amt = Number(entry.amount) || 0;
  if (entry.operation === "subtract" && amt > 0) {
    return -amt;
  }
  return amt;
}

export function isAfterEndDate(inv: { endDate?: string | null }): boolean {
  if (!inv.endDate) return false;
  const end = new Date(inv.endDate);
  if (isNaN(end.getTime())) return false;
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endMid = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  return todayMid > endMid;
}

export function isInvestmentActive(inv: { isActive?: boolean; endDate?: string | null }): boolean {
  if (typeof inv.isActive === "boolean") {
    return inv.isActive;
  }
  return !isAfterEndDate(inv);
}

/**
 * Only sub-investments marked as Done (isDone !== false) are counted.
 */
export function getSubInvestmentsNet(inv: Investment): number {
  return (inv.subInvestments || []).reduce((sum, item) => {
    if (!isEntryDone(item)) return sum;
    return sum + getInterestSignedAmount(item);
  }, 0);
}

export function getNetInvested(inv: Investment): number {
  return (Number(inv.amount) || 0) + getSubInvestmentsNet(inv);
}

/**
 * All Done interest/profit entries are added directly (positive = profit, negative = loss).
 */
export function getNetInterest(inv: Investment): number {
  return (inv.interests || []).reduce((sum, item) => {
    if (!isEntryDone(item)) return sum;
    return sum + getInterestSignedAmount(item);
  }, 0);
}

export interface FdDailyInterestInfo {
  eligible: boolean;
  enabled: boolean;
  totalDays: number;
  elapsedDays: number;
  totalExpectedInterest: number;
  interestPerDay: number;
  accruedInterest: number;
}

/**
 * Calculates per-day accrued interest strictly for Fixed Deposit investments
 * that have startDate, endDate, and endAmount.
 */
export function getFdDailyInterestInfo(inv: Investment): FdDailyInterestInfo {
  const enabled = inv.autoFdInterest !== false;
  if (
    !isFDType(inv.type) ||
    !inv.startDate ||
    !inv.endDate ||
    inv.endAmount === null ||
    inv.endAmount === undefined
  ) {
    return {
      eligible: false,
      enabled,
      totalDays: 0,
      elapsedDays: 0,
      totalExpectedInterest: 0,
      interestPerDay: 0,
      accruedInterest: 0,
    };
  }

  const start = new Date(inv.startDate);
  const end = new Date(inv.endDate);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return {
      eligible: false,
      enabled,
      totalDays: 0,
      elapsedDays: 0,
      totalExpectedInterest: 0,
      interestPerDay: 0,
      accruedInterest: 0,
    };
  }

  const startMid = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const endMid = new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime();
  const now = new Date();
  const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  const totalDays = Math.max(1, Math.round((endMid - startMid) / MS_PER_DAY));
  const rawElapsed = Math.floor((todayMid - startMid) / MS_PER_DAY);
  const elapsedDays = Math.min(totalDays, Math.max(0, rawElapsed));

  const totalExpectedInterest = Number(inv.endAmount) - getNetInvested(inv);
  const interestPerDay = totalExpectedInterest / totalDays;
  const accruedInterest = interestPerDay * elapsedDays;

  return {
    eligible: true,
    enabled,
    totalDays,
    elapsedDays,
    totalExpectedInterest,
    interestPerDay,
    accruedInterest,
  };
}

/**
 * Returns whether this investment's return is currently Unrealized (Active Stocks / Gold)
 * vs Realized (Inactive investments or non-market investments).
 */
export function isUnrealizedReturn(inv: Investment): boolean {
  return isInvestmentActive(inv);
}

/**
 * Return calculation:
 * 1. Stocks & Gold:
 *    - Active (Unrealized Return): if currentValue is set -> Current Value + Interest - Net Invested, else Interest.
 *    - Inactive (Realized Return): if endAmount is set -> End Amount + Interest - Net Invested;
 *      else if currentValue is set -> Current Value + Interest - Net Invested; else Interest.
 * 2. Other types (Fixed Deposit, Recurring Deposit, Bond, etc.):
 *    - After End Date (with End Amount): End Amount + Interest - Net Invested.
 *    - Otherwise: Interest (+ Fixed Deposit daily accrued return when enabled).
 */
export function getInvestmentProfit(inv: Investment): number {
  const entriesInterest = getNetInterest(inv);
  const netInvested = getNetInvested(inv);

  if (isMarketAssetType(inv.type)) {
    const active = isInvestmentActive(inv);
    if (active) {
      if (inv.currentValue !== null && inv.currentValue !== undefined) {
        return Number(inv.currentValue) + entriesInterest - netInvested;
      }
      return entriesInterest;
    } else {
      if (inv.endAmount !== null && inv.endAmount !== undefined) {
        return Number(inv.endAmount) + entriesInterest - netInvested;
      }
      if (inv.currentValue !== null && inv.currentValue !== undefined) {
        return Number(inv.currentValue) + entriesInterest - netInvested;
      }
      return entriesInterest;
    }
  }

  if (
    isAfterEndDate(inv) &&
    inv.endAmount !== null &&
    inv.endAmount !== undefined
  ) {
    return Number(inv.endAmount) + entriesInterest - netInvested;
  }

  const fdInfo = getFdDailyInterestInfo(inv);
  if (fdInfo.eligible && fdInfo.enabled) {
    return entriesInterest + fdInfo.accruedInterest;
  }
  return entriesInterest;
}

export function formatINR(value: number, showSign = false): string {
  const num = Number(value) || 0;
  const absFormatted = Math.abs(num).toLocaleString("en-IN", {
    maximumFractionDigits: 2,
  });
  if (num < 0) return `-₹${absFormatted}`;
  if (showSign && num > 0) return `+₹${absFormatted}`;
  return `₹${absFormatted}`;
}

export function formatDateShort(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function toDateInputValue(dateStr?: string | null): string {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-CA");
}
