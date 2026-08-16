import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import MonthlyBudget from "@/models/MonthlyBudget";

// If you have a separate mongoose connection utility, import it. 
// Otherwise, we can use the native MongoDB client for both.
const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const year = parseInt(searchParams.get("year") || new Date().getFullYear().toString());

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    // 1. Fetch budgets from the database
    // We use the native db collection here to avoid Mongoose connection issues
    // Mongoose typically lowercases and pluralizes the model name to "monthlybudgets"
    const budgets = await db.collection("monthlybudgets").find({ year }).toArray();

    // 2. Fetch all expenses for the given year
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(year, 11, 31, 23, 59, 59);
    
    const expenses = await db
      .collection("expenses")
      .find({
        date: { $gte: startDate, $lte: endDate }
      })
      .toArray();

    // 3. Aggregate data month by month
    const yearlyData = Array.from({ length: 12 }, (_, i) => {
      const monthNum = i + 1;
      
      // Find budget/salary for this specific month
      const budget = budgets.find(b => b.month === monthNum);
      const salary = budget ? budget.salary : 0;
      
      // Calculate total expenses for this month
      const monthlySpent = expenses
        .filter(e => new Date(e.date).getMonth() === i)
        .reduce((sum, e) => sum + (Number(e.amount) || 0), 0);

      return {
        month: monthNum,
        salary,
        spent: monthlySpent,
        saved: salary - monthlySpent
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