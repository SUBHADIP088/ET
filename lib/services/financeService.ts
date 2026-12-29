import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { toUserObjectId, userIdFilter } from "@/lib/pluginAuth";
import {
  RawInvestmentDoc,
  serializeInvestment,
} from "@/lib/services/investmentMath";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

async function getDb() {
  const client = await clientPromise;
  return client.db(DB_NAME);
}

export interface TransactionFilters {
  type?: "all" | "expense" | "income";
  category?: string;
  search?: string;
  year?: number;
  month?: number;
  startDate?: string;
  endDate?: string;
  sortBy?: "newest" | "oldest" | "highest" | "lowest";
  limit?: number;
}

export async function getFinancialSummary(
  userId: string,
  opts?: { year?: number; month?: number }
) {
  const db = await getDb();
  const uidFilter = userIdFilter(userId);
  const now = new Date();
  const year = opts?.year || now.getFullYear();
  const month = opts?.month || now.getMonth() + 1;

  const [expenses, incomes, investments, weeklyBudgets] = await Promise.all([
    db.collection("expenses").find({ userId: uidFilter }).toArray(),
    db.collection("income").find({ userId: uidFilter }).toArray(),
    db.collection("investments").find({ userId: uidFilter }).toArray(),
    db
      .collection("weeklybudgets")
      .find({ userId: uidFilter, year, month })
      .toArray(),
  ]);

  const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const balance = totalIncome - totalExpense;

  const monthExpenses = expenses.filter((e) => {
    const d = new Date(e.date);
    return d.getFullYear() === year && d.getMonth() + 1 === month;
  });
  const monthIncomes = incomes.filter((i) => {
    const d = new Date(i.date);
    return d.getFullYear() === year && d.getMonth() + 1 === month;
  });

  const monthSpent = monthExpenses.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );
  const monthIncome = monthIncomes.reduce(
    (s, i) => s + (Number(i.amount) || 0),
    0
  );
  const monthBudgetLimit = weeklyBudgets.reduce(
    (s, w) => s + (Number(w.budget) || 0),
    0
  );

  const catMap = new Map<string, { amount: number; count: number }>();
  monthExpenses.forEach((e) => {
    const cat = String(e.category || "Other");
    const prev = catMap.get(cat) || { amount: 0, count: 0 };
    catMap.set(cat, {
      amount: prev.amount + (Number(e.amount) || 0),
      count: prev.count + 1,
    });
  });

  const topCategories = Array.from(catMap.entries())
    .map(([category, stats]) => ({
      category,
      amount: stats.amount,
      count: stats.count,
      sharePct:
        monthSpent > 0
          ? Math.round((stats.amount / monthSpent) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  // Accurate investment math via shared engine
  const serializedInv = investments.map((inv) =>
    serializeInvestment(inv as unknown as RawInvestmentDoc)
  );
  const activeInv = serializedInv.filter((i) => i.isActive);
  const inactiveInv = serializedInv.filter((i) => !i.isActive);

  const activeNetInvested = activeInv.reduce((s, i) => s + i.netInvested, 0);
  const activeProfit = Math.round(
    activeInv.reduce((s, i) => s + i.profit, 0) * 100
  ) / 100;
  const activeCurrentValue =
    Math.round((activeNetInvested + activeProfit) * 100) / 100;
  const activeReturnPct =
    activeNetInvested > 0
      ? Math.round((activeProfit / activeNetInvested) * 10000) / 100
      : 0;
  const inactiveRealizedProfit = Math.round(
    inactiveInv.reduce((s, i) => s + i.profit, 0) * 100
  ) / 100;

  return {
    currency: "INR",
    overall: {
      totalIncome,
      totalExpense,
      balance,
      savingsRatePct:
        totalIncome > 0
          ? Math.round((balance / totalIncome) * 1000) / 10
          : 0,
      totalTransactions: expenses.length + incomes.length,
    },
    period: {
      year,
      month,
      income: monthIncome,
      spent: monthSpent,
      netSavings: monthIncome - monthSpent,
      budgetLimit: monthBudgetLimit,
      budgetRemaining:
        monthBudgetLimit > 0 ? monthBudgetLimit - monthSpent : null,
      budgetUsedPct:
        monthBudgetLimit > 0
          ? Math.round((monthSpent / monthBudgetLimit) * 1000) / 10
          : null,
      topCategories,
    },
    investments: {
      totalCount: serializedInv.length,
      activeCount: activeInv.length,
      inactiveCount: inactiveInv.length,
      activeNetInvested,
      activeCurrentValue,
      activeUnrealizedProfit: activeProfit,
      activeReturnPct,
      inactiveRealizedProfit,
    },
  };
}

export async function listTransactions(
  userId: string,
  filters: TransactionFilters = {}
) {
  const db = await getDb();
  const uidFilter = userIdFilter(userId);
  const type = filters.type || "all";
  const category = (filters.category || "").trim().toLowerCase();
  const search = (filters.search || "").trim().toLowerCase();
  const sortBy = filters.sortBy || "newest";
  const limit = Math.min(Math.max(Number(filters.limit) || 25, 1), 100);

  const [expenses, incomes] = await Promise.all([
    type === "income"
      ? Promise.resolve([])
      : db.collection("expenses").find({ userId: uidFilter }).toArray(),
    type === "expense"
      ? Promise.resolve([])
      : db.collection("income").find({ userId: uidFilter }).toArray(),
  ]);

  const startMs = filters.startDate
    ? new Date(`${filters.startDate.slice(0, 10)}T00:00:00Z`).getTime()
    : null;
  const endMs = filters.endDate
    ? new Date(`${filters.endDate.slice(0, 10)}T23:59:59.999Z`).getTime()
    : null;

  const combined = [
    ...expenses.map((e) => ({
      id: String(e._id),
      type: "expense" as const,
      title: String(e.title || ""),
      amount: Number(e.amount) || 0,
      category: String(e.category || "Other"),
      paymentMethod: String(e.paymentMethod || "Cash"),
      showInWeeklyBudget: e.showInWeeklyBudget !== false,
      date: e.date ? new Date(e.date).toISOString() : null,
      description: String(e.description || e.notes || ""),
    })),
    ...incomes.map((i) => ({
      id: String(i._id),
      type: "income" as const,
      title: String(i.title || i.source || "Income"),
      amount: Number(i.amount) || 0,
      category: String(i.category || i.source || "Salary"),
      paymentMethod: String(i.paymentMethod || "Bank"),
      showInWeeklyBudget: false,
      date: i.date ? new Date(i.date).toISOString() : null,
      description: String(i.description || i.notes || ""),
    })),
  ].filter((item) => {
    if (category && item.category.toLowerCase() !== category) return false;
    if (search) {
      const hay =
        `${item.title} ${item.category} ${item.description} ${item.paymentMethod}`.toLowerCase();
      if (!hay.includes(search)) return false;
    }
    if (item.date) {
      const d = new Date(item.date);
      if (filters.year && d.getFullYear() !== Number(filters.year)) return false;
      if (filters.month && d.getMonth() + 1 !== Number(filters.month)) return false;
      if (startMs !== null && d.getTime() < startMs) return false;
      if (endMs !== null && d.getTime() > endMs) return false;
    } else if (filters.year || filters.month || startMs !== null || endMs !== null) {
      return false;
    }
    return true;
  });

  combined.sort((a, b) => {
    if (sortBy === "highest") return b.amount - a.amount;
    if (sortBy === "lowest") return a.amount - b.amount;
    const ta = a.date ? new Date(a.date).getTime() : 0;
    const tb = b.date ? new Date(b.date).getTime() : 0;
    return sortBy === "oldest" ? ta - tb : tb - ta;
  });

  const totalExpense = combined
    .filter((t) => t.type === "expense")
    .reduce((s, t) => s + t.amount, 0);
  const totalIncome = combined
    .filter((t) => t.type === "income")
    .reduce((s, t) => s + t.amount, 0);

  return {
    totalMatched: combined.length,
    returnedCount: Math.min(combined.length, limit),
    totalExpense,
    totalIncome,
    netFlow: totalIncome - totalExpense,
    transactions: combined.slice(0, limit),
  };
}

export async function createTransaction(
  userId: string,
  input: {
    type?: "expense" | "income";
    title: string;
    amount: number;
    category?: string;
    date?: string;
    description?: string;
    paymentMethod?: string;
    showInWeeklyBudget?: boolean;
  }
) {
  const type = input.type === "income" ? "income" : "expense";
  const title = String(input.title || "").trim();
  const amount = Number(input.amount);
  if (!title || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Valid title and positive amount are required.");
  }

  const category = String(
    input.category || (type === "income" ? "Salary" : "Other")
  ).trim();
  const description = String(input.description || "").trim();
  const parsedDate = input.date ? new Date(input.date) : new Date();
  const date = Number.isNaN(parsedDate.getTime()) ? new Date() : parsedDate;
  const now = new Date();

  const db = await getDb();
  const doc =
    type === "income"
      ? {
          userId: toUserObjectId(userId),
          title,
          amount,
          category,
          date,
          description,
          notes: description,
          createdAt: now,
          updatedAt: now,
        }
      : {
          userId: toUserObjectId(userId),
          title,
          amount,
          category,
          description,
          notes: description,
          date,
          paymentMethod: String(input.paymentMethod || "Cash").trim(),
          showInWeeklyBudget: input.showInWeeklyBudget !== false,
          createdAt: now,
          updatedAt: now,
        };

  const col = type === "income" ? "income" : "expenses";
  const res = await db.collection(col).insertOne(doc);

  return {
    id: String(res.insertedId),
    type,
    title,
    amount,
    category,
    date: date.toISOString(),
    description,
    paymentMethod: type === "expense" ? doc.paymentMethod : undefined,
  };
}

export async function updateTransaction(
  userId: string,
  id: string,
  type: "expense" | "income",
  updates: {
    title?: string;
    amount?: number;
    category?: string;
    date?: string;
    description?: string;
    paymentMethod?: string;
    showInWeeklyBudget?: boolean;
  }
) {
  if (!ObjectId.isValid(id)) {
    throw new Error("Invalid transaction id.");
  }
  const db = await getDb();
  const col = type === "income" ? "income" : "expenses";
  const setFields: Record<string, unknown> = { updatedAt: new Date() };

  if (updates.title !== undefined) setFields.title = String(updates.title).trim();
  if (updates.amount !== undefined) {
    const amt = Number(updates.amount);
    if (!Number.isFinite(amt) || amt <= 0) throw new Error("Amount must be positive.");
    setFields.amount = amt;
  }
  if (updates.category !== undefined) setFields.category = String(updates.category).trim();
  if (updates.description !== undefined) {
    const desc = String(updates.description).trim();
    setFields.description = desc;
    setFields.notes = desc;
  }
  if (updates.date !== undefined) {
    const d = new Date(updates.date);
    if (!Number.isNaN(d.getTime())) setFields.date = d;
  }
  if (type === "expense" && updates.paymentMethod !== undefined) {
    setFields.paymentMethod = String(updates.paymentMethod).trim();
  }
  if (type === "expense" && updates.showInWeeklyBudget !== undefined) {
    setFields.showInWeeklyBudget = Boolean(updates.showInWeeklyBudget);
  }

  const res = await db.collection(col).updateOne(
    { _id: new ObjectId(id), userId: userIdFilter(userId) },
    { $set: setFields }
  );
  if (res.matchedCount === 0) {
    throw new Error("Transaction not found.");
  }
  return { updated: true, id, type };
}

export async function deleteTransaction(
  userId: string,
  id: string,
  type: "expense" | "income"
) {
  if (!ObjectId.isValid(id)) {
    throw new Error("Invalid transaction id.");
  }
  const db = await getDb();
  const col = type === "income" ? "income" : "expenses";
  const res = await db.collection(col).deleteOne({
    _id: new ObjectId(id),
    userId: userIdFilter(userId),
  });
  if (res.deletedCount === 0) {
    throw new Error("Transaction not found.");
  }
  return { deleted: true, id, type };
}

export async function getBudgetReport(
  userId: string,
  year?: number,
  month?: number
) {
  const db = await getDb();
  const uidFilter = userIdFilter(userId);
  const now = new Date();
  const targetYear = year || now.getFullYear();
  const targetMonth = month || now.getMonth() + 1;

  const [monthlyDoc, weeklyDocs, allExpenses] = await Promise.all([
    db
      .collection("monthlybudgets")
      .findOne({ userId: uidFilter, year: targetYear, month: targetMonth }),
    db
      .collection("weeklybudgets")
      .find({ userId: uidFilter, year: targetYear, month: targetMonth })
      .sort({ weekNumber: 1 })
      .toArray(),
    db.collection("expenses").find({ userId: uidFilter }).toArray(),
  ]);

  const monthExpenses = allExpenses.filter((e) => {
    const d = new Date(e.date);
    return d.getFullYear() === targetYear && d.getMonth() + 1 === targetMonth;
  });

  const weeklyExpenses = monthExpenses.filter(
    (e) => e.showInWeeklyBudget !== false
  );
  const excludedTotal = monthExpenses
    .filter((e) => e.showInWeeklyBudget === false)
    .reduce((s, e) => s + (Number(e.amount) || 0), 0);

  const totalSpent = monthExpenses.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );
  const totalBudget = weeklyDocs.reduce(
    (s, w) => s + (Number(w.budget) || 0),
    0
  );

  const weeks = weeklyDocs.map((w, idx) => {
    const start = w.startDate ? new Date(w.startDate) : null;
    const end = w.endDate ? new Date(w.endDate) : null;
    const spent =
      start && end
        ? weeklyExpenses
            .filter((e) => {
              const d = new Date(e.date);
              return d >= start && d <= end;
            })
            .reduce((s, e) => s + (Number(e.amount) || 0), 0)
        : 0;
    const budget = Number(w.budget) || 0;
    return {
      weekNumber: w.weekNumber || idx + 1,
      budget,
      spent,
      remaining: budget - spent,
      usedPct: budget > 0 ? Math.round((spent / budget) * 1000) / 10 : 0,
    };
  });

  return {
    currency: "INR",
    year: targetYear,
    month: targetMonth,
    salary: Number(monthlyDoc?.salary) || 0,
    totalBudget,
    totalSpent,
    excludedFromWeeklyBudget: excludedTotal,
    remaining: totalBudget - totalSpent,
    usedPct:
      totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 1000) / 10 : 0,
    weeks,
  };
}

export async function getCategoryBreakdown(
  userId: string,
  year?: number,
  month?: number
) {
  const db = await getDb();
  const uidFilter = userIdFilter(userId);
  const expenses = await db
    .collection("expenses")
    .find({ userId: uidFilter })
    .toArray();

  const filtered = expenses.filter((e) => {
    if (!year && !month) return true;
    const d = new Date(e.date);
    if (year && d.getFullYear() !== year) return false;
    if (month && d.getMonth() + 1 !== month) return false;
    return true;
  });

  const totalSpent = filtered.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const map = new Map<string, { amount: number; count: number }>();
  filtered.forEach((e) => {
    const cat = String(e.category || "Other");
    const prev = map.get(cat) || { amount: 0, count: 0 };
    map.set(cat, {
      amount: prev.amount + (Number(e.amount) || 0),
      count: prev.count + 1,
    });
  });

  const categories = Array.from(map.entries())
    .map(([category, stats]) => ({
      category,
      amount: stats.amount,
      count: stats.count,
      sharePct:
        totalSpent > 0
          ? Math.round((stats.amount / totalSpent) * 1000) / 10
          : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    currency: "INR",
    year: year || "all",
    month: month || "all",
    totalSpent,
    categories,
  };
}

export async function listInvestments(
  userId: string,
  filters: {
    status?: "active" | "inactive" | "all";
    type?: string;
    search?: string;
  } = {}
) {
  const db = await getDb();
  const uidFilter = userIdFilter(userId);
  const status = filters.status || "active";
  const typeFilter = (filters.type || "").trim().toLowerCase();
  const search = (filters.search || "").trim().toLowerCase();

  const docs = await db
    .collection("investments")
    .find({ userId: uidFilter })
    .sort({ createdAt: -1 })
    .toArray();

  const items = docs
    .map((inv) => serializeInvestment(inv as unknown as RawInvestmentDoc))
    .filter((inv) => {
      if (status === "active" && !inv.isActive) return false;
      if (status === "inactive" && inv.isActive) return false;
      if (typeFilter && !inv.type.toLowerCase().includes(typeFilter)) return false;
      if (search) {
        const hay = `${inv.name} ${inv.type} ${inv.description}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

  const totalNetInvested = items.reduce((s, i) => s + i.netInvested, 0);
  const totalProfit =
    Math.round(items.reduce((s, i) => s + i.profit, 0) * 100) / 100;
  const totalCurrentValue =
    Math.round((totalNetInvested + totalProfit) * 100) / 100;
  const overallReturnPct =
    totalNetInvested > 0
      ? Math.round((totalProfit / totalNetInvested) * 10000) / 100
      : 0;

  return {
    currency: "INR",
    status,
    count: items.length,
    totals: {
      totalNetInvested,
      totalCurrentValue,
      totalProfit,
      overallReturnPct,
    },
    investments: items,
  };
}

export async function createInvestment(
  userId: string,
  input: {
    name: string;
    amount: number;
    type?: string;
    startDate?: string;
    endDate?: string | null;
    endAmount?: number | null;
    currentValue?: number | null;
    description?: string;
    autoFdInterest?: boolean;
  }
) {
  const name = String(input.name || "").trim();
  const amount = Number(input.amount);
  const type = String(input.type || "Fixed Deposit").trim();
  const startDate = String(
    input.startDate || new Date().toISOString().slice(0, 10)
  );

  if (!name || !Number.isFinite(amount) || amount <= 0) {
    throw new Error("Valid name and positive amount are required.");
  }

  const db = await getDb();
  const now = new Date();
  const doc = {
    userId: toUserObjectId(userId),
    name,
    type,
    amount,
    startDate,
    endDate: input.endDate ? String(input.endDate) : null,
    endAmount:
      input.endAmount !== undefined && input.endAmount !== null
        ? Number(input.endAmount)
        : null,
    currentValue:
      input.currentValue !== undefined && input.currentValue !== null
        ? Number(input.currentValue)
        : null,
    isActive: true,
    autoFdInterest: Boolean(input.autoFdInterest),
    description: String(input.description || "").trim(),
    subInvestments: [],
    interests: [],
    createdAt: now,
    updatedAt: now,
  };

  const res = await db.collection("investments").insertOne(doc);
  return serializeInvestment({ ...doc, _id: res.insertedId });
}

export async function updateInvestment(
  userId: string,
  id: string,
  updates: {
    name?: string;
    currentValue?: number | null;
    endAmount?: number | null;
    endDate?: string | null;
    isActive?: boolean;
    description?: string;
  }
) {
  if (!ObjectId.isValid(id)) {
    throw new Error("Invalid investment id.");
  }
  const db = await getDb();
  const setFields: Record<string, unknown> = { updatedAt: new Date() };

  if (updates.name !== undefined) setFields.name = String(updates.name).trim();
  if (updates.currentValue !== undefined)
    setFields.currentValue =
      updates.currentValue === null ? null : Number(updates.currentValue);
  if (updates.endAmount !== undefined)
    setFields.endAmount =
      updates.endAmount === null ? null : Number(updates.endAmount);
  if (updates.endDate !== undefined)
    setFields.endDate = updates.endDate ? String(updates.endDate) : null;
  if (updates.isActive !== undefined)
    setFields.isActive = Boolean(updates.isActive);
  if (updates.description !== undefined)
    setFields.description = String(updates.description).trim();

  const res = await db.collection("investments").updateOne(
    { _id: new ObjectId(id), userId: userIdFilter(userId) },
    { $set: setFields }
  );
  if (res.matchedCount === 0) {
    throw new Error("Investment not found.");
  }
  const updated = await db
    .collection("investments")
    .findOne({ _id: new ObjectId(id) });
  return updated
    ? serializeInvestment(updated as unknown as RawInvestmentDoc)
    : { id, updated: true };
}
