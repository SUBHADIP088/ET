import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const users = await db
      .collection("users")
      .find({}, { projection: { passwordHash: 0, email: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    return NextResponse.json(users);
  } catch (error) {
    console.error("Admin list users error:", error);
    return NextResponse.json(
      { error: "Failed to load users." },
      { status: 500 }
    );
  }
}
