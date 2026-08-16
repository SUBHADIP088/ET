import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

function getMonthInfo(year: number, month: number) {
  const firstDay = new Date(year, month - 1, 1);
  const lastDay = new Date(year, month, 0);

  // Find the exact Monday that starts this calendar view
  const startDayOfWeek = firstDay.getDay(); 
  const daysToSubtract = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;
  const adjustedFirstDay = new Date(firstDay);
  adjustedFirstDay.setDate(firstDay.getDate() - daysToSubtract);
  adjustedFirstDay.setHours(0, 0, 0, 0);

  // Find the exact Sunday that ends this calendar view
  const endDayOfWeek = lastDay.getDay();
  const daysToAdd = endDayOfWeek === 0 ? 0 : 7 - endDayOfWeek;
  const adjustedLastDay = new Date(lastDay);
  adjustedLastDay.setDate(lastDay.getDate() + daysToAdd);
  adjustedLastDay.setHours(23, 59, 59, 999);

  const weeks = [];
  let current = new Date(adjustedFirstDay);
  let weekNumber = 1;

  while (current < adjustedLastDay) {
    const weekStart = new Date(current);
    const weekEnd = new Date(current);
    weekEnd.setDate(current.getDate() + 6); 
    weekEnd.setHours(23, 59, 59, 999);

    // Create a unique, universal ID based on the Monday start date (YYYY-MM-DD)
    const startDateStr = `${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`;

    weeks.push({
      id: startDateStr,
      weekNumber,
      startDate: new Date(weekStart),
      endDate: new Date(weekEnd),
      budget: 0,
    });

    current.setDate(current.getDate() + 7);
    weekNumber++;
  }
  
  return weeks;
}

/* GET MONTHLY SALARY + WEEKLY BUDGETS */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const now = new Date();
    
    const year = parseInt(searchParams.get("year") || String(now.getFullYear()));
    const month = parseInt(searchParams.get("month") || String(now.getMonth() + 1));

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    // 1. Fetch Salary for the month
    let monthlyBudget = await db.collection("monthlybudgets").findOne({ year, month });

    // 2. Generate the visual weeks for this month's calendar page
    const generatedWeeks = getMonthInfo(year, month);
    const weekIds = generatedWeeks.map(w => w.id);

    // 3. Fetch ONLY the saved budgets that match these specific weeks
    const savedWeeks = await db.collection("weeklybudgets").find({ 
      id: { $in: weekIds } 
    }).toArray();

    // 4. Merge them together
    const finalWeeks = generatedWeeks.map(gw => {
      const saved = savedWeeks.find(sw => sw.id === gw.id);
      return {
        ...gw,
        budget: saved ? saved.budget : 0
      };
    });

    return NextResponse.json({
      year,
      month,
      salary: monthlyBudget?.salary || 0,
      weeks: finalWeeks
    });
  } catch (error) {
    console.error("GET Budget Error:", error);
    return NextResponse.json(
      { error: "Failed to fetch monthly budget" },
      { status: 500 }
    );
  }
}

/* SAVE MONTHLY SALARY AND WEEKLY BUDGETS */
export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { year, month, salary, weeks } = body;

    if (typeof year !== "number" || typeof month !== "number" || !Array.isArray(weeks)) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    // 1. Save Salary independently to monthlybudgets
    await db.collection("monthlybudgets").updateOne(
      { year, month },
      { 
        $set: { salary: Number(salary) || 0, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() }
      },
      { upsert: true }
    );

    // 2. Save each week independently to weeklybudgets using bulkWrite
    const bulkOps = weeks.map((w: any) => ({
      updateOne: {
        filter: { id: w.id }, // The unique YYYY-MM-DD start date
        update: {
          $set: {
            id: w.id,
            startDate: new Date(w.startDate),
            endDate: new Date(w.endDate),
            budget: Number(w.budget) || 0,
            updatedAt: new Date()
          },
          $setOnInsert: {
            createdAt: new Date()
          }
        },
        upsert: true
      }
    }));

    if (bulkOps.length > 0) {
      await db.collection("weeklybudgets").bulkWrite(bulkOps);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("PUT Budget Error:", error);
    return NextResponse.json(
      { error: "Failed to save monthly budget" },
      { status: 500 }
    );
  }
}