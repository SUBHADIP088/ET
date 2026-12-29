import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/publicOrigin";

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);

  return NextResponse.json(
    {
      resource: `${origin}/api/mcp`,
      authorization_servers: [origin],
      scopes_supported: ["finance:read", "finance:write"],
      bearer_methods_supported: ["header"],
    },
    {
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "no-store",
      },
    }
  );
}
