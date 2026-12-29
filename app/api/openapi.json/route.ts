import { NextResponse } from "next/server";
import { getPublicOrigin } from "@/lib/publicOrigin";

export async function GET(request: Request) {
  const origin = getPublicOrigin(request);

  const schema = {
    openapi: "3.1.0",
    info: {
      title: "ET · Expense Tracker ChatGPT Plugin API",
      version: "1.0.0",
      description:
        "Connect ChatGPT / Custom GPT Actions to your personal ET Expense Tracker to inspect balances, budgets, transactions, and investments, or log new entries.",
    },
    servers: [{ url: origin }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          description:
            "Generate your personal API key in Settings -> ChatGPT Plugin & Custom GPT.",
        },
      },
    },
    security: [{ BearerAuth: [] }],
    paths: {
      "/api/chatgpt/summary": {
        get: {
          operationId: "getFinancialSummary",
          summary: "Get overall financial summary",
          description:
            "Returns total balance, total income, total expenses, current month budget vs spent, top spending categories, and active investment portfolio totals.",
          responses: {
            "200": {
              description: "Financial summary JSON",
            },
          },
        },
      },
      "/api/chatgpt/transactions": {
        get: {
          operationId: "listTransactions",
          summary: "List or search expenses and income",
          parameters: [
            {
              name: "type",
              in: "query",
              required: false,
              schema: { type: "string", enum: ["all", "expense", "income"] },
            },
            {
              name: "category",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
            {
              name: "search",
              in: "query",
              required: false,
              schema: { type: "string" },
            },
            {
              name: "limit",
              in: "query",
              required: false,
              schema: { type: "integer", default: 20 },
            },
          ],
          responses: {
            "200": { description: "List of matching transactions" },
          },
        },
        post: {
          operationId: "addTransaction",
          summary: "Add a new expense or income transaction",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["title", "amount", "category"],
                  properties: {
                    type: {
                      type: "string",
                      enum: ["expense", "income"],
                      default: "expense",
                    },
                    title: { type: "string" },
                    amount: { type: "number" },
                    category: { type: "string" },
                    date: {
                      type: "string",
                      description: "ISO date string (defaults to now)",
                    },
                    description: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Created transaction" },
          },
        },
      },
      "/api/chatgpt/investments": {
        get: {
          operationId: "listInvestments",
          summary: "List user investments with active/inactive filter",
          parameters: [
            {
              name: "status",
              in: "query",
              required: false,
              schema: {
                type: "string",
                enum: ["all", "active", "inactive"],
                default: "active",
              },
            },
          ],
          responses: {
            "200": { description: "List of investments and portfolio totals" },
          },
        },
        post: {
          operationId: "addInvestment",
          summary: "Create a new investment holding",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "amount", "type", "startDate"],
                  properties: {
                    name: { type: "string" },
                    amount: { type: "number" },
                    type: { type: "string" },
                    startDate: { type: "string", description: "YYYY-MM-DD" },
                    endDate: { type: "string", description: "Optional YYYY-MM-DD" },
                    endAmount: { type: "number" },
                    currentValue: { type: "number" },
                    description: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "201": { description: "Created investment" },
          },
        },
      },
    },
  };

  return NextResponse.json(schema, {
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Cache-Control": "no-store",
    },
  });
}
