import crypto from "crypto";
import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/publicOrigin";
import clientPromise from "@/lib/mongodb";
import { getSessionUser } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getPublicOrigin(request);
  const user = await getSessionUser();

  if (!user) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("next", `${url.pathname}${url.search}`);
    return NextResponse.redirect(loginUrl);
  }

  // Forward OAuth params to the consent UI page
  const consentUrl = new URL("/oauth/consent", origin);
  url.searchParams.forEach((v, k) => consentUrl.searchParams.set(k, v));
  return NextResponse.redirect(consentUrl);
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const clientId = String(body.client_id || "").trim();
    const redirectUri = String(body.redirect_uri || "").trim();
    const state = String(body.state || "");
    const codeChallenge = String(body.code_challenge || "").trim();
    const codeChallengeMethod = String(body.code_challenge_method || "S256");
    const scope = String(body.scope || "finance:read finance:write");

    if (!redirectUri) {
      return NextResponse.json(
        { error: "Missing redirect_uri" },
        { status: 400 }
      );
    }

    const code = `et_code_${crypto.randomBytes(24).toString("hex")}`;
    const client = await clientPromise;
    const db = client.db(DB_NAME);

    await db.collection("oauth_codes").insertOne({
      code,
      userId: user.userId,
      username: user.username,
      name: user.name,
      role: user.role,
      clientId,
      redirectUri,
      codeChallenge,
      codeChallengeMethod,
      scope,
      used: false,
      expiresAt: new Date(Date.now() + 5 * 60 * 1000),
      createdAt: new Date(),
    });

    const target = new URL(redirectUri);
    target.searchParams.set("code", code);
    if (state) target.searchParams.set("state", state);

    return NextResponse.json({ redirectTo: target.toString() });
  } catch {
    return NextResponse.json(
      { error: "Failed to create authorization code" },
      { status: 400 }
    );
  }
}
