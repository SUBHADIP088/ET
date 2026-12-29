import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const userId = new ObjectId(auth.user.userId);
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const incomeResult = await db
      .collection("income")
      .aggregate([
        { $match: { userId } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray();

    const expenseResult = await db
      .collection("expenses")
      .aggregate([
        { $match: { userId } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray();

    const categoryBreakdown = await db
      .collection("expenses")
      .aggregate([
        { $match: { userId } },
        { $group: { _id: "$category", amount: { $sum: "$amount" } } },
        { $sort: { amount: -1 } },
      ])
      .toArray();

    const recentExpenses = await db
      .collection("expenses")
      .find({ userId })
      .sort({ date: -1 })
      .limit(10)
      .toArray();

    const recentIncomes = await db
      .collection("income")
      .find({ userId })
      .sort({ date: -1 })
      .limit(10)
      .toArray();

    const combinedTransactions = [
      ...recentExpenses.map((e: any) => ({ ...e, type: "expense" })),
      ...recentIncomes.map((i: any) => ({
        ...i,
        category: i.source || "Income",
        type: "income",
      })),
    ]
      .sort((a: any, b: any) => new Date(b.date).getTime() - new Date(a.date).getTime())
      .slice(0, 10);

    const totalIncome = incomeResult[0]?.total || 0;
    const totalExpense = expenseResult[0]?.total || 0;

    return NextResponse.json({
      totalIncome,
      totalExpense,
      balance: totalIncome - totalExpense,
      categoryBreakdown,
      recentTransactions: combinedTransactions,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
