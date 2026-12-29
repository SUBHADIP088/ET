import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET() {

  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const dbUser = ObjectId.isValid(auth.user.userId)
      ? await db
          .collection("users")
          .findOne(
            { _id: new ObjectId(auth.user.userId) },
            { projection: { passwordHash: 0, email: 0 } }
          )
      : null;

    if (!dbUser) {
      return NextResponse.json({ user: auth.user });
    }

    return NextResponse.json({
      user: {
        userId: dbUser._id.toString(),
        username: dbUser.username || dbUser.name,
        name: dbUser.name || dbUser.username,
        role: dbUser.role === "admin" ? "admin" : "user",
        status: dbUser.status || "approved",
      },
    });
  } catch (error) {
    console.error("Auth Me Error:", error);
    return NextResponse.json({ user: auth.user });
  }
}
