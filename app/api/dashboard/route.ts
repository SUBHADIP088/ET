import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    // Calculate Totals
    const incomeResult = await db.collection("income").aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]).toArray();
    const expenseResult = await db.collection("expenses").aggregate([{ $group: { _id: null, total: { $sum: "$amount" } } }]).toArray();
    
    const categoryBreakdown = await db.collection("expenses").aggregate([
      { $group: { _id: "$category", amount: { $sum: "$amount" } } },
      { $sort: { amount: -1 } },
    ]).toArray();

    // Fetch Recents from BOTH collections
    const recentExpenses = await db.collection("expenses").find({}).sort({ date: -1 }).limit(10).toArray();
    const recentIncomes = await db.collection("income").find({}).sort({ date: -1 }).limit(10).toArray();

    // Combine, map types, and sort descending
    const combinedTransactions = [
      ...recentExpenses.map(e => ({ ...e, type: "expense" })),
      ...recentIncomes.map(i => ({ ...i, category: i.source || "Income", type: "income" }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
     .slice(0, 10); // Return top 10 combined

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