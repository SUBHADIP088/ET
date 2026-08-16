import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const expenses = await db
      .collection("expenses")
      .find({})
      .sort({ date: -1 })
      .toArray();
    return NextResponse.json(expenses);
  } catch (error) {
    console.error("Error fetching expenses:", error);
    return NextResponse.json(
      { error: "Failed to fetch expenses" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      title,
      amount,
      category,
      description,
      date,
      paymentMethod,
      showInWeeklyBudget,
    } = body;

    // Basic validation
    if (!title || amount === undefined || !category || !date) {
      return NextResponse.json(
        {
          error: "Title, amount, category and date are required",
        },
        { status: 400 }
      );
    }
    if (Number(amount) <= 0) {
      return NextResponse.json(
        {
          error: "Amount must be greater than 0",
        },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const expense = {
      title: title.trim(),
      amount: Number(amount),
      category,
      description: description?.trim() || "",
      date: new Date(date),
      paymentMethod: paymentMethod || "Cash",
      // Default to true if missing (for older records or generic additions)
      showInWeeklyBudget: showInWeeklyBudget !== false, 
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db
      .collection("expenses")
      .insertOne(expense);

    return NextResponse.json(
      {
        message: "Expense created successfully",
        expense: {
          ...expense,
          _id: result.insertedId,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating expense:", error);
    return NextResponse.json(
      { error: "Failed to create expense" },
      { status: 500 }
    );
  }
}