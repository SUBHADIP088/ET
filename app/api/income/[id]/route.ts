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
      return NextResponse.json({ error: "Invalid income ID" }, { status: 400 });
    }
    const userId = new ObjectId(auth.user.userId);
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const income = await db
      .collection("income")
      .findOne({ _id: new ObjectId(id), userId });

    if (!income) {
      return NextResponse.json({ error: "Income not found" }, { status: 404 });
    }

    return NextResponse.json(income);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to fetch income" },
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
      return NextResponse.json({ error: "Invalid income ID" }, { status: 400 });
    }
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

    const result = await db.collection("income").updateOne(
      { _id: new ObjectId(id), userId },
      {
        $set: {
          title: title.trim(),
          amount: numericAmount,
          source,
          description: description?.trim() || "",
          date: new Date(date),
          updatedAt: new Date(),
        },
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Income not found" }, { status: 404 });
    }

    const income = await db
      .collection("income")
      .findOne({ _id: new ObjectId(id), userId });

    return NextResponse.json({
      message: "Income updated successfully",
      income,
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to update income" },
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
      return NextResponse.json({ error: "Invalid income ID" }, { status: 400 });
    }
    const userId = new ObjectId(auth.user.userId);
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const result = await db
      .collection("income")
      .deleteOne({ _id: new ObjectId(id), userId });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Income not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Income deleted successfully" });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Failed to delete income" },
      { status: 500 }
    );
  }
}
