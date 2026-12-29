import { NextResponse } from "next/server";
import { requirePluginAuth } from "@/lib/pluginAuth";
import {
  listInvestments,
  createInvestment,
  updateInvestment,
} from "@/lib/services/financeService";

export async function GET(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  const url = new URL(request.url);
  const data = await listInvestments(user.userId, {
    status:
      (url.searchParams.get("status") as "active" | "inactive" | "all") ||
      "active",
    type: url.searchParams.get("type") || undefined,
    search: url.searchParams.get("search") || undefined,
  });

  return NextResponse.json(data, {
    headers: { "Access-Control-Allow-Origin": "*" },
  });
}

export async function POST(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  try {
    const body = await request.json();
    const created = await createInvestment(user.userId, {
      name: String(body.name || ""),
      amount: Number(body.amount),
      type: body.type ? String(body.type) : undefined,
      startDate: body.startDate ? String(body.startDate) : undefined,
      endDate: body.endDate ? String(body.endDate) : null,
      endAmount: body.endAmount !== undefined ? Number(body.endAmount) : null,
      currentValue:
        body.currentValue !== undefined ? Number(body.currentValue) : null,
      description: body.description ? String(body.description) : undefined,
      autoFdInterest: Boolean(body.autoFdInterest),
    });

    return NextResponse.json(
      { message: "Investment created successfully.", investment: created },
      { status: 201, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid request." },
      { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}

export async function PATCH(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  try {
    const body = await request.json();
    const updated = await updateInvestment(
      user.userId,
      String(body.id || ""),
      body
    );
    return NextResponse.json(
      { message: "Investment updated.", investment: updated },
      { headers: { "Access-Control-Allow-Origin": "*" } }
    );
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}
