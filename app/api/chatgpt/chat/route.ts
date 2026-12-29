import { NextResponse } from "next/server";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";
import { toUserObjectId, userIdFilter } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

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

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    // Quick-add natural language parser: e.g. "Add expense 450 Food Lunch" or "Add income 50000 Salary"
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

      const col = type === "income" ? "income" : "expenses";
      await db.collection(col).insertOne({
        userId: toUserObjectId(user.userId),
        title,
        amount,
        category,
        date: new Date(),
        description: "Logged via ET ChatGPT Assistant",
        notes: "Logged via ET ChatGPT Assistant",
        paymentMethod: type === "expense" ? "Cash" : undefined,
        showInWeeklyBudget: type === "expense" ? true : undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      return NextResponse.json({
        reply: `Done! Logged ${type} **${title}** for **₹${amount.toLocaleString(
          "en-IN"
        )}** under **${category}**. Refresh the page to see it in your ledger.`,
        source: "action",
      });
    }

    // Gather live financial snapshot for this user
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;

    const [expenses, incomes, investments, weeklyBudgets] = await Promise.all([
      db.collection("expenses").find({ userId: userIdFilter(user.userId) }).toArray(),
      db.collection("income").find({ userId: userIdFilter(user.userId) }).toArray(),
      db.collection("investments").find({ userId: userIdFilter(user.userId) }).toArray(),
      db
        .collection("weeklybudgets")
        .find({ userId: userIdFilter(user.userId), year, month })
        .toArray(),
    ]);

    const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
    const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const balance = totalIncome - totalExpense;

    const monthExpenses = expenses.filter((e) => {
      const d = new Date(e.date);
      return d.getFullYear() === year && d.getMonth() + 1 === month;
    });
    const monthSpent = monthExpenses.reduce(
      (s, e) => s + (Number(e.amount) || 0),
      0
    );
    const monthBudget = weeklyBudgets.reduce(
      (s, w) => s + (Number(w.budget) || 0),
      0
    );

    const catMap = new Map<string, number>();
    monthExpenses.forEach((e) => {
      const c = String(e.category || "Other");
      catMap.set(c, (catMap.get(c) || 0) + (Number(e.amount) || 0));
    });
    const topCats = Array.from(catMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);

    const todayStr = now.toISOString().slice(0, 10);
    const activeInv = investments.filter((inv) =>
      typeof inv.isActive === "boolean"
        ? inv.isActive
        : !inv.endDate || String(inv.endDate).slice(0, 10) >= todayStr
    );
    const activeInvested = activeInv.reduce(
      (s, i) => s + (Number(i.amount) || 0),
      0
    );

    const contextSummary = {
      user: user.name,
      currency: "INR (₹)",
      totalIncome,
      totalExpense,
      balance,
      currentMonthSpent: monthSpent,
      currentMonthBudget: monthBudget,
      topMonthCategories: topCats.map(([category, amount]) => ({
        category,
        amount,
      })),
      activeInvestmentsCount: activeInv.length,
      activeInvestmentsBase: activeInvested,
    };

    // If OPENAI_API_KEY is configured, call ChatGPT API with live user context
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
                contextSummary
              )}. Remind the user they can also type "add expense 450 Food Lunch" to log a transaction instantly.`,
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

    // Smart local financial analyzer fallback when OPENAI_API_KEY isn't set yet
    const lower = message.toLowerCase();
    let reply = "";
    if (lower.includes("budget")) {
      reply =
        monthBudget > 0
          ? `This month you've spent ₹${monthSpent.toLocaleString(
              "en-IN"
            )} out of your ₹${monthBudget.toLocaleString(
              "en-IN"
            )} budget (₹${(monthBudget - monthSpent).toLocaleString(
              "en-IN"
            )} remaining).`
          : `You've spent ₹${monthSpent.toLocaleString(
              "en-IN"
            )} this month, and no weekly budget limits are set yet in Analytics.`;
    } else if (lower.includes("invest") || lower.includes("portfolio")) {
      reply = `You currently have ${
        activeInv.length
      } active investments totaling ₹${activeInvested.toLocaleString(
        "en-IN"
      )} in base principal.`;
    } else if (lower.includes("top") || lower.includes("category")) {
      reply =
        topCats.length > 0
          ? `Top categories this month: ${topCats
              .map(([c, a]) => `${c} (₹${a.toLocaleString("en-IN")})`)
              .join(", ")}.`
          : "No expenses recorded for this month yet.";
    } else {
      reply = `Here's your live snapshot: Balance ₹${balance.toLocaleString(
        "en-IN"
      )} (Income ₹${totalIncome.toLocaleString(
        "en-IN"
      )} · Expenses ₹${totalExpense.toLocaleString(
        "en-IN"
      )}), ${activeInv.length} active investments. Tip: Type "add expense 450 Food Lunch" to log instantly, or add OPENAI_API_KEY in .env.local for full ChatGPT replies.`;
    }

    return NextResponse.json({ reply, source: "local" });
  } catch {
    return NextResponse.json(
      { error: "Failed to process chat request." },
      { status: 500 }
    );
  }
}
