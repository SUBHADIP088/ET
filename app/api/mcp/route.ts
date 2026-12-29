import { NextResponse } from "next/server";
import { requirePluginAuth } from "@/lib/pluginAuth";
import { getPublicOrigin } from "@/lib/publicOrigin";
import {
  getFinancialSummary,
  listTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getBudgetReport,
  getCategoryBreakdown,
  listInvestments,
  createInvestment,
  updateInvestment,
} from "@/lib/services/financeService";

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
      "Get the user's complete financial summary in INR: overall balance, total income, total expenses, savings rate, period budget vs spent, top spending categories, and exact active/inactive investment portfolio totals (including sub-investments, done interests, and FD daily accrual).",
    inputSchema: {
      type: "object",
      properties: {
        year: { type: "number", description: "Optional 4-digit year (defaults to current year)" },
        month: { type: "number", description: "Optional month 1-12 (defaults to current month)" },
      },
    },
  },
  {
    name: "list_transactions",
    description:
      "List, filter, or search expenses and income transactions with totals. Supports filtering by type, category, keyword search, year/month, or exact date range.",
    inputSchema: {
      type: "object",
      properties: {
        type: { type: "string", enum: ["all", "expense", "income"] },
        category: { type: "string" },
        search: { type: "string" },
        year: { type: "number" },
        month: { type: "number", description: "1-12" },
        startDate: { type: "string", description: "YYYY-MM-DD" },
        endDate: { type: "string", description: "YYYY-MM-DD" },
        sortBy: { type: "string", enum: ["newest", "oldest", "highest", "lowest"] },
        limit: { type: "number", description: "1-100 (default 25)" },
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
        type: { type: "string", enum: ["expense", "income"], default: "expense" },
        title: { type: "string" },
        amount: { type: "number" },
        category: { type: "string" },
        date: { type: "string", description: "ISO date string (defaults to now)" },
        description: { type: "string" },
        paymentMethod: { type: "string", description: "e.g. Cash, UPI, Credit Card (default Cash)" },
        showInWeeklyBudget: { type: "boolean", description: "Default true for expenses" },
      },
    },
  },
  {
    name: "update_transaction",
    description: "Update an existing expense or income transaction by its id.",
    inputSchema: {
      type: "object",
      required: ["id", "type"],
      properties: {
        id: { type: "string" },
        type: { type: "string", enum: ["expense", "income"] },
        title: { type: "string" },
        amount: { type: "number" },
        category: { type: "string" },
        date: { type: "string" },
        description: { type: "string" },
        paymentMethod: { type: "string" },
        showInWeeklyBudget: { type: "boolean" },
      },
    },
  },
  {
    name: "delete_transaction",
    description: "Delete an expense or income transaction by its id and type.",
    inputSchema: {
      type: "object",
      required: ["id", "type"],
      properties: {
        id: { type: "string" },
        type: { type: "string", enum: ["expense", "income"] },
      },
    },
  },
  {
    name: "get_budget_report",
    description:
      "Get the full monthly and week-by-week budget vs actual spending report for any year and month.",
    inputSchema: {
      type: "object",
      properties: {
        year: { type: "number" },
        month: { type: "number", description: "1-12" },
      },
    },
  },
  {
    name: "get_category_breakdown",
    description:
      "Get category-by-category expense totals, transaction counts, and percentage shares for a specific month/year or all time.",
    inputSchema: {
      type: "object",
      properties: {
        year: { type: "number" },
        month: { type: "number", description: "1-12" },
      },
    },
  },
  {
    name: "list_investments",
    description:
      "List investments with exact calculated netInvested, currentValue, profit/loss, and returnPct (matching the webapp calculation engine).",
    inputSchema: {
      type: "object",
      properties: {
        status: { type: "string", enum: ["active", "inactive", "all"], default: "active" },
        type: { type: "string", description: "Optional asset type filter (e.g. Fixed Deposit, Stocks, Gold)" },
        search: { type: "string" },
      },
    },
  },
  {
    name: "add_investment",
    description: "Create a new investment holding in ET Expense Tracker.",
    inputSchema: {
      type: "object",
      required: ["name", "amount", "type", "startDate"],
      properties: {
        name: { type: "string" },
        amount: { type: "number" },
        type: { type: "string" },
        startDate: { type: "string", description: "YYYY-MM-DD" },
        endDate: { type: "string" },
        endAmount: { type: "number" },
        currentValue: { type: "number" },
        description: { type: "string" },
        autoFdInterest: { type: "boolean" },
      },
    },
  },
  {
    name: "update_investment",
    description:
      "Update an existing investment (e.g. update currentValue for Stocks/Gold, toggle isActive, or update endAmount/description).",
    inputSchema: {
      type: "object",
      required: ["id"],
      properties: {
        id: { type: "string" },
        name: { type: "string" },
        currentValue: { type: "number" },
        endAmount: { type: "number" },
        endDate: { type: "string" },
        isActive: { type: "boolean" },
        description: { type: "string" },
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
      toolsCount: MCP_TOOLS.length,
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
          serverInfo: { name: "et-expense-tracker", version: "2.0.0" },
        },
      },
      { headers: CORS_HEADERS }
    );
  }
  if (method === "ping") {
    return NextResponse.json({ jsonrpc: "2.0", id, result: {} }, { headers: CORS_HEADERS });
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

    try {
      let data: unknown;

      switch (toolName) {
        case "get_financial_summary":
          data = await getFinancialSummary(user.userId, {
            year: args.year ? Number(args.year) : undefined,
            month: args.month ? Number(args.month) : undefined,
          });
          break;
        case "list_transactions":
          data = await listTransactions(user.userId, {
            type: (args.type as "all" | "expense" | "income") || "all",
            category: args.category ? String(args.category) : undefined,
            search: args.search ? String(args.search) : undefined,
            year: args.year ? Number(args.year) : undefined,
            month: args.month ? Number(args.month) : undefined,
            startDate: args.startDate ? String(args.startDate) : undefined,
            endDate: args.endDate ? String(args.endDate) : undefined,
            sortBy: (args.sortBy as "newest" | "oldest" | "highest" | "lowest") || "newest",
            limit: args.limit ? Number(args.limit) : 25,
          });
          break;
        case "add_transaction":
          data = await createTransaction(user.userId, {
            type: args.type === "income" ? "income" : "expense",
            title: String(args.title || ""),
            amount: Number(args.amount),
            category: args.category ? String(args.category) : undefined,
            date: args.date ? String(args.date) : undefined,
            description: args.description ? String(args.description) : undefined,
            paymentMethod: args.paymentMethod ? String(args.paymentMethod) : undefined,
            showInWeeklyBudget:
              args.showInWeeklyBudget !== undefined
                ? Boolean(args.showInWeeklyBudget)
                : true,
          });
          break;
        case "update_transaction":
          data = await updateTransaction(
            user.userId,
            String(args.id || ""),
            args.type === "income" ? "income" : "expense",
            {
              title: args.title !== undefined ? String(args.title) : undefined,
              amount: args.amount !== undefined ? Number(args.amount) : undefined,
              category: args.category !== undefined ? String(args.category) : undefined,
              date: args.date !== undefined ? String(args.date) : undefined,
              description: args.description !== undefined ? String(args.description) : undefined,
              paymentMethod: args.paymentMethod !== undefined ? String(args.paymentMethod) : undefined,
              showInWeeklyBudget:
                args.showInWeeklyBudget !== undefined
                  ? Boolean(args.showInWeeklyBudget)
                  : undefined,
            }
          );
          break;
        case "delete_transaction":
          data = await deleteTransaction(
            user.userId,
            String(args.id || ""),
            args.type === "income" ? "income" : "expense"
          );
          break;
        case "get_budget_report":
          data = await getBudgetReport(
            user.userId,
            args.year ? Number(args.year) : undefined,
            args.month ? Number(args.month) : undefined
          );
          break;
        case "get_category_breakdown":
          data = await getCategoryBreakdown(
            user.userId,
            args.year ? Number(args.year) : undefined,
            args.month ? Number(args.month) : undefined
          );
          break;
        case "list_investments":
          data = await listInvestments(user.userId, {
            status: (args.status as "active" | "inactive" | "all") || "active",
            type: args.type ? String(args.type) : undefined,
            search: args.search ? String(args.search) : undefined,
          });
          break;
        case "add_investment":
          data = await createInvestment(user.userId, {
            name: String(args.name || ""),
            amount: Number(args.amount),
            type: args.type ? String(args.type) : undefined,
            startDate: args.startDate ? String(args.startDate) : undefined,
            endDate: args.endDate ? String(args.endDate) : null,
            endAmount: args.endAmount !== undefined ? Number(args.endAmount) : null,
            currentValue: args.currentValue !== undefined ? Number(args.currentValue) : null,
            description: args.description ? String(args.description) : undefined,
            autoFdInterest: Boolean(args.autoFdInterest),
          });
          break;
        case "update_investment":
          data = await updateInvestment(user.userId, String(args.id || ""), {
            name: args.name !== undefined ? String(args.name) : undefined,
            currentValue:
              args.currentValue !== undefined ? Number(args.currentValue) : undefined,
            endAmount:
              args.endAmount !== undefined ? Number(args.endAmount) : undefined,
            endDate: args.endDate !== undefined ? String(args.endDate) : undefined,
            isActive:
              args.isActive !== undefined ? Boolean(args.isActive) : undefined,
            description:
              args.description !== undefined ? String(args.description) : undefined,
          });
          break;
        default:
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
            content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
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
