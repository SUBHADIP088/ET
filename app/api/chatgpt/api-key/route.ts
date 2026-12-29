import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { generatePluginApiKey } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET() {
  const { user, error } = await requireAuth();
  if (error || !user) return error;

  const client = await clientPromise;
  const db = client.db(DB_NAME);
  const existing = await db.collection("plugin_api_keys").findOne({
    userId: user.userId,
    revoked: { $ne: true },
  });

  return NextResponse.json({
    hasKey: Boolean(existing),
    keyPrefix: existing?.keyPrefix || null,
    createdAt: existing?.createdAt || null,
    lastUsedAt: existing?.lastUsedAt || null,
  });
}

export async function POST() {
  const { user, error } = await requireAuth();
  if (error || !user) return error;

  const client = await clientPromise;
  const db = client.db(DB_NAME);
  const col = db.collection("plugin_api_keys");

  // Revoke any previous key for this user
  await col.updateMany(
    { userId: user.userId, revoked: { $ne: true } },
    { $set: { revoked: true, revokedAt: new Date() } }
  );

  const { rawKey, keyHash, keyPrefix } = generatePluginApiKey();
  const now = new Date();

  await col.insertOne({
    userId: user.userId,
    username: user.username,
    name: user.name,
    role: user.role,
    keyHash,
    keyPrefix,
    revoked: false,
    createdAt: now,
    lastUsedAt: null,
  });

  return NextResponse.json({
    apiKey: rawKey,
    keyPrefix,
    createdAt: now.toISOString(),
  });
}

export async function DELETE() {
  const { user, error } = await requireAuth();
  if (error || !user) return error;

  const client = await clientPromise;
  const db = client.db(DB_NAME);
  await db.collection("plugin_api_keys").updateMany(
    { userId: user.userId, revoked: { $ne: true } },
    { $set: { revoked: true, revokedAt: new Date() } }
  );

  return NextResponse.json({ revoked: true });
}
