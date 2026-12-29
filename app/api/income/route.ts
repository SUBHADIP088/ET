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

    const income = await db
      .collection("income")
      .find({ userId })
      .sort({ date: -1 })
      .toArray();

    return NextResponse.json(income);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch income" },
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
    const { title, amount, source, description, date } = body;

    if (!title || amount === undefined || !source || !date) {
      return NextResponse.json(
        { error: "Title, amount, source and date are required" },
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

    const income = {
      userId,
      title: title.trim(),
      amount: numericAmount,
      source,
      description: description?.trim() || "",
      date: new Date(date),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("income").insertOne(income);

    return NextResponse.json(
      {
        message: "Income created successfully",
        income: { ...income, _id: result.insertedId },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to create income" },
      { status: 500 }
    );
  }
}
