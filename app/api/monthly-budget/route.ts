import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

function getMonthInfo(year: number, month: number) {
  // Use UTC Noon to safely avoid any midnight timezone shifts while calculating the grid
  const firstDay = new Date(Date.UTC(year, month - 1, 1, 12, 0, 0));
  const lastDay = new Date(Date.UTC(year, month, 0, 12, 0, 0));

  // Determine the start of the first week (Monday)
  const startDayOfWeek = firstDay.getUTCDay();
  const daysToSubtract = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

  const current = new Date(Date.UTC(year, month - 1, 1 - daysToSubtract, 12, 0, 0));
  
  // Determine the end of the last week (Sunday)
  const endDayOfWeek = lastDay.getUTCDay();
  const daysToAdd = endDayOfWeek === 0 ? 0 : 7 - endDayOfWeek;
  
  // FIXED: Changed `month` to `month - 1` so it doesn't accidentally pull in next month's calendar
  const endCal = new Date(Date.UTC(year, month - 1, lastDay.getUTCDate() + daysToAdd, 12, 0, 0));

  const weeks = [];
  let weekNumber = 1;

  // Generate strict 7-day chunks
  while (current < endCal) {
    const weekStart = new Date(current);
    const weekEnd = new Date(current);
    weekEnd.setUTCDate(current.getUTCDate() + 6); // Exactly 6 days ahead makes it Sunday

    const startY = weekStart.getUTCFullYear();
    const startM = String(weekStart.getUTCMonth() + 1).padStart(2, '0');
    const startD = String(weekStart.getUTCDate()).padStart(2, '0');

    const endY = weekEnd.getUTCFullYear();
    const endM = String(weekEnd.getUTCMonth() + 1).padStart(2, '0');
    const endD = String(weekEnd.getUTCDate()).padStart(2, '0');

    const id = `${startY}-${startM}-${startD}`;

    weeks.push({
      id,
      weekNumber,
      // Pass pure strings without "Z" so the frontend parses them correctly in Local Time
      startDate: `${startY}-${startM}-${startD}T00:00:00`,
      endDate: `${endY}-${endM}-${endD}T23:59:59`,
      budget: 0,
    });

    // Advance by exactly 7 days
    current.setUTCDate(current.getUTCDate() + 7);
    weekNumber++;
  }
  
  return weeks;
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const now = new Date();
    const year = parseInt(searchParams.get("year") || String(now.getFullYear()));
    const month = parseInt(searchParams.get("month") || String(now.getMonth() + 1));

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const monthlyBudget = await db.collection("monthlybudgets").findOne({ year, month });
    const generatedWeeks = getMonthInfo(year, month);
    const weekIds = generatedWeeks.map(w => w.id);

    const savedWeeks = await db.collection("weeklybudgets").find({ 
      id: { $in: weekIds } 
    }).toArray();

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

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const { year, month, salary, weeks } = body;

    if (typeof year !== "number" || typeof month !== "number" || !Array.isArray(weeks)) {
      return NextResponse.json({ error: "Invalid request data" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    await db.collection("monthlybudgets").updateOne(
      { year, month },
      { 
        $set: { salary: Number(salary) || 0, updatedAt: new Date() },
        $setOnInsert: { createdAt: new Date() }
      },
      { upsert: true }
    );

    const bulkOps = weeks.map((w: any) => ({
      updateOne: {
        filter: { id: w.id },
        update: {
          $set: {
            id: w.id,
            startDate: new Date(w.startDate),
            endDate: new Date(w.endDate),
            budget: Number(w.budget) || 0,
            updatedAt: new Date()
          },
          $setOnInsert: { createdAt: new Date() }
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