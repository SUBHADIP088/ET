import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

interface Params {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const body = await request.json();
    const status = body?.status;
    if (!["approved", "rejected", "pending"].includes(status)) {
      return NextResponse.json(
        { error: "Status must be approved, rejected, or pending." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const target = await db
      .collection("users")
      .findOne({ _id: new ObjectId(id) });

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (target.role === "admin") {
      return NextResponse.json(
        { error: "Cannot change approval status of an admin account." },
        { status: 400 }
      );
    }

    await db.collection("users").updateOne(
      { _id: new ObjectId(id) },
      { $set: { status, updatedAt: new Date() } }
    );

    return NextResponse.json({ message: `User marked as ${status}.`, status });
  } catch (error) {
    console.error("Admin update user error:", error);
    return NextResponse.json(
      { error: "Failed to update user status." },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, { params }: Params) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid user ID." }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const target = await db
      .collection("users")
      .findOne({ _id: new ObjectId(id) });

    if (!target) {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }

    if (target.role === "admin") {
      return NextResponse.json(
        { error: "Cannot delete an admin account." },
        { status: 400 }
      );
    }

    await db.collection("users").deleteOne({ _id: new ObjectId(id) });
    return NextResponse.json({ message: "User deleted." });
  } catch (error) {
    console.error("Admin delete user error:", error);
    return NextResponse.json(
      { error: "Failed to delete user." },
      { status: 500 }
    );
  }
}
