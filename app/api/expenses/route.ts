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
    const expenses = await db
      .collection("expenses")
      .find({ userId })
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
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const userId = new ObjectId(auth.user.userId);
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

    if (!title || amount === undefined || !category || !date) {
      return NextResponse.json(
        { error: "Title, amount, category and date are required" },
        { status: 400 }
      );
    }
    if (Number(amount) <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const expense = {
      userId,
      title: title.trim(),
      amount: Number(amount),
      category,
      description: description?.trim() || "",
      date: new Date(date),
      paymentMethod: paymentMethod || "Cash",
      showInWeeklyBudget: showInWeeklyBudget !== false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("expenses").insertOne(expense);

    return NextResponse.json(
      {
        message: "Expense created successfully",
        expense: { ...expense, _id: result.insertedId },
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
