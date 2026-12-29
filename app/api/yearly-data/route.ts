import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const userId = new ObjectId(auth.user.userId);
    const { searchParams } = new URL(request.url);
    const year = parseInt(
      searchParams.get("year") || new Date().getFullYear().toString()
    );
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59);

    const expenses = await db
      .collection("expenses")
      .find({ userId, date: { $gte: startDate, $lte: endDate } })
      .toArray();

    const incomes = await db
      .collection("income")
      .find({ userId, date: { $gte: startDate, $lte: endDate } })
      .toArray();

    const yearlyData = Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      const monthlyIncome = incomes
        .filter((e) => new Date(e.date).getMonth() === i)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      const monthlySpent = expenses
        .filter((e) => new Date(e.date).getMonth() === i)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      return {
        month: monthNum,
        salary: monthlyIncome,
        spent: monthlySpent,
        saved: monthlyIncome - monthlySpent,
      };
    });

    return NextResponse.json(yearlyData);
  } catch (error) {
    console.error("Yearly Data API Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch yearly data" },
      { status: 500 }
    );
  }
}
