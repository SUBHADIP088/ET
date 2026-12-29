import { NextResponse } from "next/server";
import { requirePluginAuth } from "@/lib/pluginAuth";
import { getFinancialSummary } from "@/lib/services/financeService";

export async function GET(request: Request) {
  const { user, error } = await requirePluginAuth(request);
  if (error || !user) return error;

  const url = new URL(request.url);
  const year = url.searchParams.get("year");
  const month = url.searchParams.get("month");

  const summary = await getFinancialSummary(user.userId, {
    year: year ? Number(year) : undefined,
    month: month ? Number(month) : undefined,
  });

  return NextResponse.json(
    { account: { name: user.name, username: user.username }, ...summary },
    { headers: { "Access-Control-Allow-Origin": "*" } }
  );
}
