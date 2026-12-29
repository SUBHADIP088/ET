export interface RawEntry {
  _id?: string;
  operation?: "add" | "subtract";
  amount?: number;
  date?: string;
  isDone?: boolean;
}

export interface RawInvestmentDoc {
  _id?: unknown;
  name?: string;
  type?: string;
  amount?: number;
  startDate?: string | Date;
  endDate?: string | Date | null;
  endAmount?: number | null;
  currentValue?: number | null;
  isActive?: boolean;
  autoFdInterest?: boolean;
  description?: string;
  subInvestments?: RawEntry[];
  interests?: RawEntry[];
}

export function isEntryDone(entry: { isDone?: boolean }): boolean {
  return entry.isDone !== false;
}

export function getEntrySignedAmount(entry: RawEntry): number {
  const amt = Number(entry.amount) || 0;
  return entry.operation === "subtract" ? -Math.abs(amt) : amt;
}

export function isFDType(type: string): boolean {
  const upper = String(type || "").trim().toUpperCase();
  return upper === "FIXED DEPOSIT" || upper === "FD";
}

export function isMarketAssetType(type: string): boolean {
  const upper = String(type || "").trim().toUpperCase();
  return upper.includes("STOCK") || upper.includes("GOLD") || upper.includes("MUTUAL");
}

export function toIsoDate(val?: string | Date | null): string | null {
  if (!val) return null;
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val.toISOString().slice(0, 10);
  }
  const s = String(val).trim();
  return s ? s.slice(0, 10) : null;
}

export function isInvestmentActive(inv: RawInvestmentDoc): boolean {
  if (typeof inv.isActive === "boolean") return inv.isActive;
  const end = toIsoDate(inv.endDate);
  if (!end) return true;
  const today = new Date().toISOString().slice(0, 10);
  return end >= today;
}

export function getSubInvestmentsNet(inv: RawInvestmentDoc): number {
  return (inv.subInvestments || [])
    .filter(isEntryDone)
    .reduce((sum, entry) => sum + getEntrySignedAmount(entry), 0);
}

export function getNetInvested(inv: RawInvestmentDoc): number {
  return (Number(inv.amount) || 0) + getSubInvestmentsNet(inv);
}

export function getNetInterest(inv: RawInvestmentDoc): number {
  return (inv.interests || [])
    .filter(isEntryDone)
    .reduce((sum, entry) => sum + getEntrySignedAmount(entry), 0);
}

export function getFdAutoAccruedInterest(inv: RawInvestmentDoc): number {
  if (!isFDType(inv.type || "") || !inv.autoFdInterest) return 0;
  const startStr = toIsoDate(inv.startDate);
  const endStr = toIsoDate(inv.endDate);
  const endAmt = inv.endAmount !== null && inv.endAmount !== undefined ? Number(inv.endAmount) : null;
  if (!startStr || !endStr || endAmt === null || !Number.isFinite(endAmt)) return 0;

  const start = new Date(`${startStr}T00:00:00Z`).getTime();
  const end = new Date(`${endStr}T00:00:00Z`).getTime();
  const now = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime();
  const totalDays = Math.max(Math.round((end - start) / 86400000), 1);
  const elapsedDays = Math.min(Math.max(Math.round((now - start) / 86400000), 0), totalDays);

  const netInvested = getNetInvested(inv);
  const totalExpectedInterest = endAmt - netInvested;
  return (totalExpectedInterest * elapsedDays) / totalDays;
}

export function getInvestmentProfit(inv: RawInvestmentDoc): number {
  const netInvested = getNetInvested(inv);
  const netInterest = getNetInterest(inv);
  const active = isInvestmentActive(inv);

  if (
    isMarketAssetType(inv.type || "") &&
    inv.currentValue !== null &&
    inv.currentValue !== undefined &&
    Number.isFinite(Number(inv.currentValue))
  ) {
    return Number(inv.currentValue) - netInvested + netInterest;
  }

  if (active && isFDType(inv.type || "") && inv.autoFdInterest) {
    return Math.round(getFdAutoAccruedInterest(inv) + netInterest);
  }

  if (
    !active &&
    inv.endAmount !== null &&
    inv.endAmount !== undefined &&
    Number.isFinite(Number(inv.endAmount))
  ) {
    return Number(inv.endAmount) - netInvested + netInterest;
  }

  if (
    inv.endAmount !== null &&
    inv.endAmount !== undefined &&
    Number.isFinite(Number(inv.endAmount)) &&
    !isFDType(inv.type || "")
  ) {
    return Number(inv.endAmount) - netInvested + netInterest;
  }

  return netInterest;
}

export function serializeInvestment(inv: RawInvestmentDoc) {
  const active = isInvestmentActive(inv);
  const baseAmount = Number(inv.amount) || 0;
  const subInvestmentsNet = getSubInvestmentsNet(inv);
  const netInvested = baseAmount + subInvestmentsNet;
  const profit = Math.round(getInvestmentProfit(inv) * 100) / 100;
  const currentPortfolioValue = Math.round((netInvested + profit) * 100) / 100;
  const returnPct =
    netInvested > 0 ? Math.round((profit / netInvested) * 10000) / 100 : 0;

  return {
    id: String(inv._id || ""),
    name: String(inv.name || ""),
    type: String(inv.type || "Fixed Deposit"),
    status: active ? "active" : "inactive",
    isActive: active,
    startDate: toIsoDate(inv.startDate),
    endDate: toIsoDate(inv.endDate),
    baseAmount,
    subInvestmentsNet,
    netInvested,
    currentValue: currentPortfolioValue,
    endAmount:
      inv.endAmount !== null && inv.endAmount !== undefined
        ? Number(inv.endAmount)
        : null,
    profit,
    returnPct,
    returnType: active ? "Unrealized Return" : "Realized Return",
    autoFdInterest: Boolean(inv.autoFdInterest),
    description: String(inv.description || ""),
  };
}
