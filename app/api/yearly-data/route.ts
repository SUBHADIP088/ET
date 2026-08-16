import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString());
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59);
    
    // 1. Fetch all expenses for the given year
    const expenses = await db
      .collection("expenses")
      .find({
        date: { $gte: startDate, $lte: endDate }
      })
      .toArray();

    // 2. Fetch all income for the given year
    const incomes = await db
      .collection("income")
      .find({
        date: { $gte: startDate, $lte: endDate }
      })
      .toArray();

    // 3. Aggregate data month by month
    const yearlyData = Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      
      // Calculate total income for this month
      const monthlyIncome = incomes
        .filter(e => new Date(e.date).getMonth() === i)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
      
      // Calculate total expenses for this month
      const monthlySpent = expenses
        .filter(e => new Date(e.date).getMonth() === i)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      return {
        month: monthNum,
        salary: monthlyIncome, // Keep key as 'salary' so frontend charts don't break, but it represents total income
        spent: monthlySpent,
        saved: monthlyIncome - monthlySpent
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