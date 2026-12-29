import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import {
  getFinancialSummary,
  createTransaction,
} from "@/lib/services/financeService";

export async function POST(request: Request) {
  const { user, error } = await requireAuth();
  if (error || !user) return error;

  try {
    const body = await request.json();
    const message = String(body.message || "").trim();
    if (!message) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    // Quick-add natural language parser: e.g. "add expense 450 Food Lunch"
    const quickAddMatch = message.match(
      /^add\s+(expense|income)\s+₹?(\d+(?:\.\d+)?)\s+([a-zA-Z]+)(?:\s+(.+))?$/i
    );
    if (quickAddMatch) {
      const type = quickAddMatch[1].toLowerCase() as "expense" | "income";
      const amount = Number(quickAddMatch[2]);
      const category =
        quickAddMatch[3].charAt(0).toUpperCase() +
        quickAddMatch[3].slice(1).toLowerCase();
      const title = (quickAddMatch[4] || `${category} ${type}`).trim();

      await createTransaction(user.userId, {
        type,
        title,
        amount,
        category,
        description: "Logged via ET ChatGPT Assistant",
      });

      return NextResponse.json({
        reply: `Done! Logged ${type} ${title} for ₹${amount.toLocaleString(
          "en-IN"
        )} under ${category}. Refresh the page to see it in your ledger.`,
        source: "action",
      });
    }

    const summary = await getFinancialSummary(user.userId);

    // If OPENAI_API_KEY is configured, call OpenAI with the unified live snapshot
    const openaiKey = process.env.OPENAI_API_KEY;
    if (openaiKey) {
      const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
      const aiRes = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          messages: [
            {
              role: "system",
              content: `You are the ET Expense Tracker AI Finance Assistant for ${user.name}. Answer concisely in INR (₹) using ONLY this live database snapshot: ${JSON.stringify(
                summary
              )}.`,
            },
            { role: "user", content: message },
          ],
        }),
      });

      if (aiRes.ok) {
        const aiJson = await aiRes.json();
        const reply =
          aiJson?.choices?.[0]?.message?.content?.trim() ||
          "I couldn't generate a response right now.";
        return NextResponse.json({ reply, source: "openai" });
      }
    }

    const lower = message.toLowerCase();
    let reply = "";
    if (lower.includes("budget")) {
      reply =
        summary.period.budgetLimit > 0
          ? `This month you've spent ₹${summary.period.spent.toLocaleString(
              "en-IN"
            )} out of ₹${summary.period.budgetLimit.toLocaleString(
              "en-IN"
            )} (${summary.period.budgetUsedPct}% used, ₹${(
              summary.period.budgetRemaining ?? 0
            ).toLocaleString("en-IN")} remaining).`
          : `You've spent ₹${summary.period.spent.toLocaleString(
              "en-IN"
            )} this month, and no weekly budget limits are set yet in Analytics.`;
    } else if (lower.includes("invest") || lower.includes("portfolio")) {
      reply = `You have ${
        summary.investments.activeCount
      } active investments worth ₹${summary.investments.activeCurrentValue.toLocaleString(
        "en-IN"
      )} (Net Invested ₹${summary.investments.activeNetInvested.toLocaleString(
        "en-IN"
      )}, Return ${
        summary.investments.activeUnrealizedProfit >= 0 ? "+" : ""
      }₹${summary.investments.activeUnrealizedProfit.toLocaleString("en-IN")} / ${
        summary.investments.activeReturnPct
      }%).`;
    } else if (lower.includes("top") || lower.includes("category")) {
      reply =
        summary.period.topCategories.length > 0
          ? `Top categories this month: ${summary.period.topCategories
              .map((c) => `${c.category} (₹${c.amount.toLocaleString("en-IN")}, ${c.sharePct}%)`)
              .join(", ")}.`
          : "No expenses recorded for this month yet.";
    } else {
      reply = `Balance: ₹${summary.overall.balance.toLocaleString(
        "en-IN"
      )} (Income ₹${summary.overall.totalIncome.toLocaleString(
        "en-IN"
      )} · Expenses ₹${summary.overall.totalExpense.toLocaleString(
        "en-IN"
      )}). Active portfolio: ₹${summary.investments.activeCurrentValue.toLocaleString(
        "en-IN"
      )}. Type "add expense 450 Food Lunch" to log instantly.`;
    }

    return NextResponse.json({ reply, source: "local" });
  } catch {
    return NextResponse.json(
      { error: "Failed to process chat request." },
      { status: 500 }
    );
  }
}
