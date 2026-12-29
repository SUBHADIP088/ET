import crypto from "crypto";
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { generatePluginApiKey } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

function sha256Base64Url(input: string): string {
  return crypto
    .createHash("sha256")
    .update(input)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function POST(request: Request) {
  try {
    const contentType = request.headers.get("content-type") || "";
    let params: Record<string, string> = {};

    if (contentType.includes("application/json")) {
      const json = await request.json();
      Object.entries(json || {}).forEach(([k, v]) => {
        params[k] = String(v ?? "");
      });
    } else {
      const text = await request.text();
      const sp = new URLSearchParams(text);
      sp.forEach((v, k) => {
        params[k] = v;
      });
    }

    const grantType = params.grant_type;
    if (grantType !== "authorization_code") {
      return NextResponse.json(
        { error: "unsupported_grant_type" },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    const code = (params.code || "").trim();
    const codeVerifier = (params.code_verifier || "").trim();
    const redirectUri = (params.redirect_uri || "").trim();

    if (!code) {
      return NextResponse.json(
        { error: "invalid_request", error_description: "Missing code" },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const codeDoc = await db.collection("oauth_codes").findOne({ code });

    if (
      !codeDoc ||
      codeDoc.used ||
      new Date(codeDoc.expiresAt).getTime() < Date.now()
    ) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Code invalid or expired" },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    if (redirectUri && codeDoc.redirectUri && redirectUri !== codeDoc.redirectUri) {
      return NextResponse.json(
        { error: "invalid_grant", error_description: "Redirect URI mismatch" },
        { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
      );
    }

    // Verify PKCE S256 if code_challenge was supplied
    if (codeDoc.codeChallenge) {
      if (!codeVerifier) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "Missing code_verifier" },
          { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
        );
      }
      const computed =
        codeDoc.codeChallengeMethod === "plain"
          ? codeVerifier
          : sha256Base64Url(codeVerifier);
      if (computed !== codeDoc.codeChallenge) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "PKCE verification failed" },
          { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
        );
      }
    }

    // Mark authorization code as used
    await db
      .collection("oauth_codes")
      .updateOne({ _id: codeDoc._id }, { $set: { used: true, usedAt: new Date() } });

    // Issue a Bearer access token stored in plugin_api_keys (works seamlessly with /api/mcp & /api/chatgpt/*)
    const { rawKey, keyHash, keyPrefix } = generatePluginApiKey();
    await db.collection("plugin_api_keys").insertOne({
      userId: codeDoc.userId,
      username: codeDoc.username,
      name: codeDoc.name,
      role: codeDoc.role,
      keyHash,
      keyPrefix,
      source: "oauth_mcp",
      revoked: false,
      createdAt: new Date(),
      lastUsedAt: null,
    });

    return NextResponse.json(
      {
        access_token: rawKey,
        token_type: "Bearer",
        expires_in: 2592000,
        scope: codeDoc.scope || "finance:read finance:write",
      },
      {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Cache-Control": "no-store",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "server_error" },
      { status: 500, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}
