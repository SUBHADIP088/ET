import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

interface Params {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
    }
    const userId = new ObjectId(auth.user.userId);
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const expense = await db
      .collection("expenses")
      .findOne({ _id: new ObjectId(id), userId });
    if (!expense) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }
    return NextResponse.json(expense);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch expense" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
    }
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
    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const updatedExpense = {
      title: title.trim(),
      amount: numericAmount,
      category,
      description: description?.trim() || "",
      date: new Date(date),
      paymentMethod: paymentMethod || "Cash",
      showInWeeklyBudget: showInWeeklyBudget !== false,
      updatedAt: new Date(),
    };

    const result = await db
      .collection("expenses")
      .updateOne({ _id: new ObjectId(id), userId }, { $set: updatedExpense });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    const expense = await db
      .collection("expenses")
      .findOne({ _id: new ObjectId(id), userId });

    return NextResponse.json({
      message: "Expense updated successfully",
      expense,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to update expense" },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid expense ID" }, { status: 400 });
    }
    const userId = new ObjectId(auth.user.userId);
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const result = await db
      .collection("expenses")
      .deleteOne({ _id: new ObjectId(id), userId });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Expense not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Expense deleted successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to delete expense" },
      { status: 500 }
    );
  }
}
