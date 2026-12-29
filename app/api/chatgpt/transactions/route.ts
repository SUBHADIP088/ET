import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requirePluginAuth, toUserObjectId, userIdFilter } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  const url = new URL(request.url);
  const type = (url.searchParams.get("type") || "all").toLowerCase();
  const category = (url.searchParams.get("category") || "").trim().toLowerCase();
  const search = (url.searchParams.get("search") || "").trim().toLowerCase();
  const limit = Math.min(
    Math.max(parseInt(url.searchParams.get("limit") || "20", 10) || 20, 1),
    100
  );

  const client = await clientPromise;
  const db = client.db(DB_NAME);

  const [expenses, incomes] = await Promise.all([
    type === "income"
      ? Promise.resolve([])
      : db.collection("expenses").find({ userId: userIdFilter(user.userId) }).toArray(),
    type === "expense"
      ? Promise.resolve([])
      : db.collection("income").find({ userId: userIdFilter(user.userId) }).toArray(),
  ]);

  const combined = [
    ...expenses.map((e) => ({
      id: String(e._id),
      type: "expense" as const,
      title: String(e.title || ""),
      amount: Number(e.amount) || 0,
      category: String(e.category || "Other"),
      date: e.date ? new Date(e.date).toISOString() : null,
      description: String(e.description || e.notes || ""),
    })),
    ...incomes.map((i) => ({
      id: String(i._id),
      type: "income" as const,
      title: String(i.title || i.source || "Income"),
      amount: Number(i.amount) || 0,
      category: String(i.category || i.source || "Income"),
      date: i.date ? new Date(i.date).toISOString() : null,
      description: String(i.description || i.notes || ""),
    })),
  ]
    .filter((item) => {
      if (category && item.category.toLowerCase() !== category) return false;
      if (search) {
        const hay = `${item.title} ${item.category} ${item.description}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const ta = a.date ? new Date(a.date).getTime() : 0;
      const tb = b.date ? new Date(b.date).getTime() : 0;
      return tb - ta;
    })
    .slice(0, limit);

  return NextResponse.json(
    { count: combined.length, transactions: combined },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}

export async function POST(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  try {
    const body = await request.json();
    const type = body.type === "income" ? "income" : "expense";
    const title = String(body.title || "").trim();
    const amount = Number(body.amount);
    const category = String(
      body.category || (type === "income" ? "Salary" : "Other")
    ).trim();
    const description = String(body.description || body.notes || "").trim();
    const date = body.date ? new Date(body.date) : new Date();

    if (!title || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Valid title and positive amount are required." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const doc = {
      userId: toUserObjectId(user.userId),
      title,
      amount,
      category,
      date: Number.isNaN(date.getTime()) ? new Date() : date,
      description,
      notes: description,
      paymentMethod: type === "expense" ? "Cash" : undefined,
      showInWeeklyBudget: type === "expense" ? true : undefined,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const targetCol = type === "income" ? "income" : "expenses";
    const res = await db.collection(targetCol).insertOne(doc);

    return NextResponse.json(
      {
        message: `${type === "income" ? "Income" : "Expense"} recorded successfully.`,
        transaction: { id: String(res.insertedId), type, ...doc },
      },
      { status: 201, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 }
    );
  }
}
