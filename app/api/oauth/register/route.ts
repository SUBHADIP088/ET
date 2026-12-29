import crypto from "crypto";
import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";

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

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const redirectUris = Array.isArray(body.redirect_uris)
      ? body.redirect_uris.map((u: unknown) => String(u))
      : [];
    const clientName = String(body.client_name || "ChatGPT Connector").trim();
    const tokenEndpointAuthMethod = String(
      body.token_endpoint_auth_method || "none"
    );

    const clientId = `et_mcp_${crypto.randomBytes(16).toString("hex")}`;
    const issuedAt = Math.floor(Date.now() / 1000);

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    await db.collection("oauth_clients").insertOne({
      clientId,
      clientName,
      redirectUris,
      tokenEndpointAuthMethod,
      createdAt: new Date(),
    });

    return NextResponse.json(
      {
        client_id: clientId,
        client_id_issued_at: issuedAt,
        client_name: clientName,
        redirect_uris: redirectUris,
        grant_types: ["authorization_code"],
        response_types: ["code"],
        token_endpoint_auth_method: tokenEndpointAuthMethod,
      },
      {
        status: 201,
        headers: { "Access-Control-Allow-Origin": "*" },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "invalid_client_metadata" },
      { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}
