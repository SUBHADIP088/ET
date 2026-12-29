import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/publicOrigin";
import clientPromise from "@/lib/mongodb";
import { requirePluginAuth, toUserObjectId, userIdFilter } from "@/lib/pluginAuth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Mcp-Session-Id, MCP-Protocol-Version",
};

const MCP_TOOLS = [
  {
    name: "get_financial_summary",
    description:
      "Get the user's overall financial summary in INR: total balance, total income, total expenses, current month budget vs spent, top categories, and active investments count.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_transactions",
    description:
      "List or search the user's expenses and income transactions.",
    inputSchema: {
      type: "object",
      properties: {
        type: {
          type: "string",
          enum: ["all", "expense", "income"],
          description: "Filter by transaction type (default: all)",
        },
        category: {
          type: "string",
          description: "Optional category name filter (e.g. Food, Shopping)",
        },
        search: {
          type: "string",
          description: "Optional text search across title, category, and notes",
        },
        limit: {
          type: "number",
          description: "Maximum transactions to return (1-50, default 20)",
        },
      },
    },
  },
  {
    name: "add_transaction",
    description: "Log a new expense or income transaction in ET Expense Tracker.",
    inputSchema: {
      type: "object",
      required: ["title", "amount", "category"],
      properties: {
        type: {
          type: "string",
          enum: ["expense", "income"],
          description: "Transaction type (default: expense)",
        },
        title: { type: "string", description: "Short title or merchant name" },
        amount: { type: "number", description: "Positive amount in INR" },
        category: {
          type: "string",
          description: "Category (e.g. Food, Shopping, Transport, Bills, Salary)",
        },
        date: {
          type: "string",
          description: "Optional ISO date string (defaults to now)",
        },
        description: { type: "string", description: "Optional notes" },
      },
    },
  },
  {
    name: "list_investments",
    description:
      "List the user's investments (active, inactive, or all) with amounts and dates.",
    inputSchema: {
      type: "object",
      properties: {
        status: {
          type: "string",
          enum: ["active", "inactive", "all"],
          description: "Filter by active/inactive status (default: active)",
        },
      },
    },
  },
  {
    name: "add_investment",
    description: "Add a new investment holding to ET Expense Tracker.",
    inputSchema: {
      type: "object",
      required: ["name", "amount", "type", "startDate"],
      properties: {
        name: { type: "string", description: "Investment name" },
        amount: { type: "number", description: "Initial amount in INR" },
        type: {
          type: "string",
          description: "e.g. Fixed Deposit, Recurring Deposit, Stocks, Bond, Gold",
        },
        startDate: { type: "string", description: "YYYY-MM-DD" },
        endDate: { type: "string", description: "Optional YYYY-MM-DD" },
        endAmount: { type: "number", description: "Optional maturity amount" },
        currentValue: { type: "number", description: "Optional current value" },
        description: { type: "string", description: "Optional notes" },
      },
    },
  },
];

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);
  return NextResponse.json(
    {
      name: "et-expense-tracker-mcp",
      status: "ok",
      oauthMetadata: `${origin}/.well-known/oauth-authorization-server`,
    },
    { headers: CORS_HEADERS }
  );
}

export async function POST(request: Request) {
  const origin = getPublicOrigin(request);

  const { user, error } = await requirePluginAuth(request);
  if (error || !user) {
    return NextResponse.json(
      { error: "unauthorized", message: "Bearer token required" },
      {
        status: 401,
        headers: {
          ...CORS_HEADERS,
          "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
        },
      }
    );
  }

  let rpc: {
    jsonrpc?: string;
    id?: string | number | null;
    method?: string;
    params?: Record<string, unknown>;
  };

  try {
    rpc = await request.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
      { status: 400, headers: CORS_HEADERS }
    );
  }

  const id = rpc.id ?? null;
  const method = rpc.method || "";

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  if (method === "initialize") {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "et-expense-tracker", version: "1.0.0" },
        },
      },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "ping") {
    return NextResponse.json(
      { jsonrpc: "2.0", id, result: {} },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "tools/list") {
    return NextResponse.json(
      { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } },
      { headers: CORS_HEADERS }
    );
  }

  if (method === "tools/call") {
    const params = rpc.params || {};
    const toolName = String(params.name || "");
    const args = (params.arguments || {}) as Record<string, unknown>;

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    try {
      let resultPayload: unknown;

      if (toolName === "get_financial_summary") {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;
        const [expenses, incomes, investments, weeklyBudgets] = await Promise.all([
          db.collection("expenses").find({ userId: userIdFilter(user.userId) }).toArray(),
          db.collection("income").find({ userId: userIdFilter(user.userId) }).toArray(),
          db.collection("investments").find({ userId: userIdFilter(user.userId) }).toArray(),
          db.collection("weeklybudgets").find({ userId: userIdFilter(user.userId), year, month }).toArray(),
        ]);

        const totalExpense = expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
        const totalIncome = incomes.reduce((s, i) => s + (Number(i.amount) || 0), 0);
        const monthExpenses = expenses.filter((e) => {
          const d = new Date(e.date);
          return d.getFullYear() === year && d.getMonth() + 1 === month;
        });
        const monthSpent = monthExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0);
        const monthBudget = weeklyBudgets.reduce((s, w) => s + (Number(w.budget) || 0), 0);
        const todayStr = now.toISOString().slice(0, 10);
        const activeInv = investments.filter((inv) =>
          typeof inv.isActive === "boolean"
            ? inv.isActive
            : !inv.endDate || String(inv.endDate).slice(0, 10) >= todayStr
        );

        resultPayload = {
          currency: "INR",
          totalIncome,
          totalExpense,
          balance: totalIncome - totalExpense,
          currentMonthSpent: monthSpent,
          currentMonthBudget: monthBudget,
          activeInvestmentsCount: activeInv.length,
          activeInvestmentsBase: activeInv.reduce((s, i) => s + (Number(i.amount) || 0), 0),
        };
      } else if (toolName === "list_transactions") {
        const type = String(args.type || "all").toLowerCase();
        const category = String(args.category || "").trim().toLowerCase();
        const search = String(args.search || "").trim().toLowerCase();
        const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 50);

        const [expenses, incomes] = await Promise.all([
          type === "income"
            ? Promise.resolve([])
            : db.collection("expenses").find({ userId: userIdFilter(user.userId) }).toArray(),
          type === "expense"
            ? Promise.resolve([])
            : db.collection("income").find({ userId: userIdFilter(user.userId) }).toArray(),
        ]);

        const combined = [
          ...expenses.map((e) => ({
            id: String(e._id),
            type: "expense",
            title: String(e.title || ""),
            amount: Number(e.amount) || 0,
            category: String(e.category || "Other"),
            date: e.date ? new Date(e.date).toISOString() : null,
            description: String(e.description || e.notes || ""),
          })),
          ...incomes.map((i) => ({
            id: String(i._id),
            type: "income",
            title: String(i.title || i.source || "Income"),
            amount: Number(i.amount) || 0,
            category: String(i.category || i.source || "Income"),
            date: i.date ? new Date(i.date).toISOString() : null,
            description: String(i.description || i.notes || ""),
          })),
        ]
          .filter((item) => {
            if (category && item.category.toLowerCase() !== category) return false;
            if (search) {
              const hay = `${item.title} ${item.category} ${item.description}`.toLowerCase();
              if (!hay.includes(search)) return false;
            }
            return true;
          })
          .sort((a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0))
          .slice(0, limit);

        resultPayload = { count: combined.length, transactions: combined };
      } else if (toolName === "add_transaction") {
        const type = args.type === "income" ? "income" : "expense";
        const title = String(args.title || "").trim();
        const amount = Number(args.amount);
        const category = String(args.category || (type === "income" ? "Salary" : "Other")).trim();
        const description = String(args.description || "").trim();
        const date = args.date ? new Date(String(args.date)) : new Date();

        if (!title || !Number.isFinite(amount) || amount <= 0) {
          throw new Error("Valid title and positive amount are required.");
        }

        const doc = {
          userId: toUserObjectId(user.userId),
          title,
          amount,
          category,
          date: Number.isNaN(date.getTime()) ? new Date() : date,
          description,
          notes: description,
          paymentMethod: type === "expense" ? "Cash" : undefined,
          showInWeeklyBudget: type === "expense" ? true : undefined,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        const res = await db
          .collection(type === "income" ? "income" : "expenses")
          .insertOne(doc);
        resultPayload = {
          success: true,
          id: String(res.insertedId),
          type,
          title,
          amount,
          category,
        };
      } else if (toolName === "list_investments") {
        const status = String(args.status || "active").toLowerCase();
        const list = await db
          .collection("investments")
          .find({ userId: userIdFilter(user.userId) })
          .sort({ createdAt: -1 })
          .toArray();
        const todayStr = new Date().toISOString().slice(0, 10);
        const mapped = list
          .map((inv) => {
            const isActive =
              typeof inv.isActive === "boolean"
                ? inv.isActive
                : !inv.endDate || String(inv.endDate).slice(0, 10) >= todayStr;
            return {
              id: String(inv._id),
              name: String(inv.name || ""),
              type: String(inv.type || "Fixed Deposit"),
              amount: Number(inv.amount) || 0,
              startDate: inv.startDate ? String(inv.startDate).slice(0, 10) : null,
              endDate: inv.endDate ? String(inv.endDate).slice(0, 10) : null,
              endAmount: inv.endAmount ?? null,
              currentValue: inv.currentValue ?? null,
              isActive,
            };
          })
          .filter((i) =>
            status === "active" ? i.isActive : status === "inactive" ? !i.isActive : true
          );

        resultPayload = { count: mapped.length, status, investments: mapped };
      } else if (toolName === "add_investment") {
        const name = String(args.name || "").trim();
        const amount = Number(args.amount);
        const type = String(args.type || "Fixed Deposit").trim();
        const startDate = String(args.startDate || new Date().toISOString().slice(0, 10));
        if (!name || !Number.isFinite(amount) || amount <= 0) {
          throw new Error("Valid name and positive amount are required.");
        }
        const doc = {
          userId: toUserObjectId(user.userId),
          name,
          type,
          amount,
          startDate,
          endDate: args.endDate ? String(args.endDate) : null,
          endAmount: args.endAmount !== undefined ? Number(args.endAmount) : null,
          currentValue: args.currentValue !== undefined ? Number(args.currentValue) : null,
          isActive: true,
          autoFdInterest: false,
          description: String(args.description || "").trim(),
          subInvestments: [],
          interests: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        const res = await db.collection("investments").insertOne(doc);
        resultPayload = { success: true, id: String(res.insertedId), name, type, amount };
      } else {
        return NextResponse.json(
          {
            jsonrpc: "2.0",
            id,
            error: { code: -32601, message: `Unknown tool: ${toolName}` },
          },
          { headers: CORS_HEADERS }
        );
      }

      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: JSON.stringify(resultPayload, null, 2) }],
          },
        },
        { headers: CORS_HEADERS }
      );
    } catch (err) {
      return NextResponse.json(
        {
          jsonrpc: "2.0",
          id,
          result: {
            isError: true,
            content: [
              {
                type: "text",
                text: err instanceof Error ? err.message : "Tool execution failed",
              },
            ],
          },
        },
        { headers: CORS_HEADERS }
      );
    }
  }

  return NextResponse.json(
    {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` },
    },
    { headers: CORS_HEADERS }
  );
}
