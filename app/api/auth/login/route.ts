import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { verifyPassword, setSessionCookie } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function POST(request: Request) {
  try {

    const body = await request.json();
    const username =
      typeof body?.username === "string"
        ? body.username.trim().toLowerCase()
        : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required." },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const user = await db.collection("users").findOne({ username });

    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid username or password." },
        { status: 401 }
      );
    }

    if (user.status === "pending") {
      return NextResponse.json(
        {
          error:
            "Your account is pending admin approval. Please wait until the admin approves your request.",
          code: "PENDING_APPROVAL",
        },
        { status: 403 }
      );
    }

    if (user.status === "rejected") {
      return NextResponse.json(
        {
          error: "Your signup request was declined by the admin.",
          code: "REJECTED",
        },
        { status: 403 }
      );
    }

    const sessionUser = {
      userId: user._id.toString(),
      username: user.username,
      name: user.name || user.username,
      role: (user.role === "admin" ? "admin" : "user") as "admin" | "user",
    };

    const response = NextResponse.json({
      message: "Signed in successfully.",
      user: sessionUser,
    });

    setSessionCookie(response, sessionUser);
    return response;
  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json(
      { error: "Failed to sign in. Please try again." },
      { status: 500 }
    );
  }
}
