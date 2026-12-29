import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requirePluginAuth, toUserObjectId, userIdFilter } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  const url = new URL(request.url);
  const status = (url.searchParams.get("status") || "active").toLowerCase();

  const client = await clientPromise;
  const db = client.db(DB_NAME);

  const list = await db
    .collection("investments")
    .find({ userId: userIdFilter(user.userId) })
    .sort({ createdAt: -1 })
    .toArray();

  const todayStr = new Date().toISOString().slice(0, 10);

  const mapped = list
    .map((inv) => {
      const isActive =
        typeof inv.isActive === "boolean"
          ? inv.isActive
          : !inv.endDate || String(inv.endDate).slice(0, 10) >= todayStr;

      return {
        id: String(inv._id),
        name: String(inv.name || ""),
        type: String(inv.type || "Fixed Deposit"),
        amount: Number(inv.amount) || 0,
        startDate: inv.startDate ? String(inv.startDate).slice(0, 10) : null,
        endDate: inv.endDate ? String(inv.endDate).slice(0, 10) : null,
        endAmount:
          inv.endAmount !== null && inv.endAmount !== undefined
            ? Number(inv.endAmount)
            : null,
        currentValue:
          inv.currentValue !== null && inv.currentValue !== undefined
            ? Number(inv.currentValue)
            : null,
        isActive,
        description: String(inv.description || ""),
      };
    })
    .filter((inv) => {
      if (status === "active") return inv.isActive;
      if (status === "inactive") return !inv.isActive;
      return true;
    });

  return NextResponse.json(
    { count: mapped.length, status, investments: mapped },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}

export async function POST(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const type = String(body.type || "Fixed Deposit").trim();
    const amount = Number(body.amount);
    const startDate = String(
      body.startDate || new Date().toISOString().slice(0, 10)
    );

    if (!name || !Number.isFinite(amount) || amount <= 0) {
      return NextResponse.json(
        { error: "Valid name and positive amount are required." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const doc = {
      userId: toUserObjectId(user.userId),
      name,
      type,
      amount,
      startDate,
      endDate: body.endDate ? String(body.endDate) : null,
      endAmount:
        body.endAmount !== undefined && body.endAmount !== null
          ? Number(body.endAmount)
          : null,
      currentValue:
        body.currentValue !== undefined && body.currentValue !== null
          ? Number(body.currentValue)
          : null,
      isActive: true,
      autoFdInterest: false,
      description: String(body.description || "").trim(),
      subInvestments: [],
      interests: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const res = await db.collection("investments").insertOne(doc);

    return NextResponse.json(
      {
        message: "Investment created successfully.",
        investment: { id: String(res.insertedId), ...doc },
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
