import { ObjectId } from "mongodb";
import crypto from "crypto";
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { getSessionUser, SessionUser } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export function toUserObjectId(userId: string): ObjectId {
  return new ObjectId(userId);
}

/** Matches both ObjectId (webapp) and string userId records seamlessly */
export function userIdFilter(userId: string) {
  return ObjectId.isValid(userId)
    ? { $in: [new ObjectId(userId), userId] }
    : userId;
}


export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey).digest("hex");
}

export function generatePluginApiKey(): {
  rawKey: string;
  keyHash: string;
  keyPrefix: string;
} {
  const rawKey = `et_gpt_${crypto.randomBytes(24).toString("hex")}`;
  return {
    rawKey,
    keyHash: hashApiKey(rawKey),
    keyPrefix: `${rawKey.slice(0, 12)}...${rawKey.slice(-4)}`,
  };
}

/**
 * Authenticates requests from ChatGPT Actions / Plugins via
 * `Authorization: Bearer et_gpt_...` (or falls back to signed-in session cookie).
 */
export async function requirePluginAuth(
  request: Request
): Promise<
  { user: SessionUser; error?: undefined } | { user?: undefined; error: NextResponse }
> {
  const authHeader = request.headers.get("authorization") || "";
  const match = authHeader.match(/^Bearer\s+(.+)$/i);

  if (match && match[1]) {
    const rawKey = match[1].trim();
    const keyHash = hashApiKey(rawKey);
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const keyDoc = await db.collection("plugin_api_keys").findOne({
      keyHash,
      revoked: { $ne: true },
    });

    if (!keyDoc) {
      return {
        error: NextResponse.json(
          { error: "Invalid or revoked ChatGPT Plugin API key." },
          { status: 401 }
        ),
      };
    }

    await db
      .collection("plugin_api_keys")
      .updateOne({ _id: keyDoc._id }, { $set: { lastUsedAt: new Date() } });

    return {
      user: {
        userId: String(keyDoc.userId),
        username: String(keyDoc.username || "user"),
        name: String(keyDoc.name || keyDoc.username || "User"),
        role: keyDoc.role === "admin" ? "admin" : "user",
      },
    };
  }

  // Fallback to browser session cookie so users can also test endpoints in-browser
  const sessionUser = await getSessionUser();
  if (sessionUser) {
    return { user: sessionUser };
  }

  return {
    error: NextResponse.json(
      {
        error:
          "Unauthorized. Provide Authorization: Bearer <your-api-key> header from Settings -> ChatGPT Plugin.",
      },
      { status: 401 }
    ),
  };
}
