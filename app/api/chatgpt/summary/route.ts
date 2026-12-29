import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requirePluginAuth, toUserObjectId, userIdFilter } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  const client = await clientPromise;
  const db = client.db(DB_NAME);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const [expenses, incomes, investments, weeklyBudgets] = await Promise.all([
    db.collection("expenses").find({ userId: userIdFilter(user.userId) }).toArray(),
    db.collection("income").find({ userId: userIdFilter(user.userId) }).toArray(),
    db.collection("investments").find({ userId: userIdFilter(user.userId) }).toArray(),
    db
      .collection("weeklybudgets")
      .find({ userId: userIdFilter(user.userId), year, month })
      .toArray(),
  ]);

  const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
  const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
  const balance = totalIncome - totalExpense;

  const monthExpenses = expenses.filter((e) => {
    const d = new Date(e.date);
    return d.getFullYear() === year && d.getMonth() + 1 === month;
  });
  const monthSpent = monthExpenses.reduce(
    (s, e) => s + (Number(e.amount) || 0),
    0
  );
  const monthBudgetLimit = weeklyBudgets.reduce(
    (s, w) => s + (Number(w.budget) || 0),
    0
  );

  // Top spending categories this month
  const catMap = new Map<string, number>();
  monthExpenses.forEach((e) => {
    const cat = String(e.category || "Other");
    catMap.set(cat, (catMap.get(cat) || 0) + (Number(e.amount) || 0));
  });
  const topCategories = Array.from(catMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 5);

  // Active investments summary
  const todayStr = now.toISOString().slice(0, 10);
  const activeInvestments = investments.filter((inv) => {
    if (typeof inv.isActive === "boolean") return inv.isActive;
    if (!inv.endDate) return true;
    return String(inv.endDate).slice(0, 10) >= todayStr;
  });
  const totalActiveInvested = activeInvestments.reduce(
    (s, inv) => s + (Number(inv.amount) || 0),
    0
  );

  return NextResponse.json(
    {
      account: { name: user.name, username: user.username },
      currency: "INR",
      overall: {
        totalIncome,
        totalExpense,
        balance,
        savingsRatePct:
          totalIncome > 0
            ? Number(((balance / totalIncome) * 100).toFixed(1))
            : 0,
      },
      currentMonth: {
        year,
        month,
        spent: monthSpent,
        budgetLimit: monthBudgetLimit,
        remaining: monthBudgetLimit > 0 ? monthBudgetLimit - monthSpent : null,
        topCategories,
      },
      investments: {
        totalCount: investments.length,
        activeCount: activeInvestments.length,
        activeBaseInvested: totalActiveInvested,
      },
    },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}
