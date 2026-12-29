import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { hashPassword } from "@/lib/auth";
import { checkPasswordRules } from "@/lib/passwordRules";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function POST(request: Request) {
  try {

    const body = await request.json();
    const rawUsername =
      typeof body?.username === "string" ? body.username.trim() : "";
    const username = rawUsername.toLowerCase();
    const name =
      typeof body?.name === "string" && body.name.trim()
        ? body.name.trim()
        : rawUsername;
    const password = typeof body?.password === "string" ? body.password : "";

    if (!/^[a-z0-9_.-]{3,30}$/.test(username)) {
      return NextResponse.json(
        {
          error:
            "Username must be 3–30 characters (letters, numbers, _, ., - only).",
        },
        { status: 400 }
      );
    }

    const pwCheck = checkPasswordRules(password);
    if (!pwCheck.isValid) {
      return NextResponse.json(
        {
          error:
            "Password must be at least 8 characters and include uppercase, lowercase, a number, and a special character.",
        },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const users = db.collection("users");

    const existing = await users.findOne({ username });
    if (existing) {
      return NextResponse.json(
        { error: "This username is already taken." },
        { status: 409 }
      );
    }

    const now = new Date();
    const doc = {
      username,
      name,
      passwordHash: hashPassword(password),
      role: "user" as const,
      status: "pending" as const,
      createdAt: now,
      updatedAt: now,
    };

    await users.insertOne(doc);

    return NextResponse.json(
      {
        message:
          "Signup submitted! Your account requires admin approval before you can sign in.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Signup API Error:", error);
    return NextResponse.json(
      { error: "Failed to create account. Please try again." },
      { status: 500 }
    );
  }
}
