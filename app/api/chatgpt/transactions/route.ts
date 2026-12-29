import { NextResponse } from "next/server";
import { requirePluginAuth } from "@/lib/pluginAuth";
import {
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
} from "@/lib/services/financeService";

export async function GET(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  const url = new URL(request.url);
  const data = await listTransactions(user.userId, {
    type:
      (url.searchParams.get("type") as "all" | "expense" | "income") || "all",
    category: url.searchParams.get("category") || undefined,
    search: url.searchParams.get("search") || undefined,
    year: url.searchParams.get("year")
      ? Number(url.searchParams.get("year"))
      : undefined,
    month: url.searchParams.get("month")
      ? Number(url.searchParams.get("month"))
      : undefined,
    startDate: url.searchParams.get("startDate") || undefined,
    endDate: url.searchParams.get("endDate") || undefined,
    sortBy:
      (url.searchParams.get("sortBy") as
        | "newest"
        | "oldest"
        | "highest"
        | "lowest") || "newest",
    limit: url.searchParams.get("limit")
      ? Number(url.searchParams.get("limit"))
      : 25,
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
    const created = await createTransaction(user.userId, {
      type: body.type === "income" ? "income" : "expense",
      title: String(body.title || ""),
      amount: Number(body.amount),
      category: body.category ? String(body.category) : undefined,
      date: body.date ? String(body.date) : undefined,
      description: body.description || body.notes || undefined,
      paymentMethod: body.paymentMethod ? String(body.paymentMethod) : undefined,
      showInWeeklyBudget: body.showInWeeklyBudget,
    });

    return NextResponse.json(
      { message: "Transaction recorded successfully.", transaction: created },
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
    const res = await updateTransaction(
      user.userId,
      String(body.id || ""),
      body.type === "income" ? "income" : "expense",
      body
    );
    return NextResponse.json(res, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Update failed." },
      { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}

export async function DELETE(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  try {
    const url = new URL(request.url);
    const id = url.searchParams.get("id") || "";
    const type =
      url.searchParams.get("type") === "income" ? "income" : "expense";
    const res = await deleteTransaction(user.userId, id, type);
    return NextResponse.json(res, {
      headers: { "Access-Control-Allow-Origin": "*" },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Delete failed." },
      { status: 400, headers: { "Access-Control-Allow-Origin": "*" } }
    );
  }
}
