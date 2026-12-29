import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

interface RawEntry {
  _id?: string;
  operation?: string;
  amount?: number | string;
  date?: string;
  isDone?: boolean;
}

function sanitizeSubInvestments(entries: unknown) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((item): item is RawEntry => Boolean(item && typeof item === "object"))
    .map((item) => {
      const amount = Number(item.amount);
      const date = item.date ? new Date(item.date) : null;
      if (isNaN(amount) || amount === 0 || !date || isNaN(date.getTime())) {
        return null;
      }
      return {
        _id: item._id && typeof item._id === "string" ? item._id : new ObjectId().toString(),
        operation: "add",
        amount,
        date,
        isDone: item.isDone !== false,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

function sanitizeInterests(entries: unknown) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((item): item is RawEntry => Boolean(item && typeof item === "object"))
    .map((item) => {
      const amount = Number(item.amount);
      const date = item.date ? new Date(item.date) : null;
      if (isNaN(amount) || amount === 0 || !date || isNaN(date.getTime())) {
        return null;
      }
      return {
        _id: item._id && typeof item._id === "string" ? item._id : new ObjectId().toString(),
        operation: "add",
        amount,
        date,
        isDone: item.isDone !== false,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const userId = new ObjectId(auth.user.userId);
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const investments = await db
      .collection("investments")
      .find({ userId })
      .sort({ startDate: -1, createdAt: -1 })
      .toArray();

    return NextResponse.json(investments);
  } catch (error) {
    console.error("Error fetching investments:", error);
    return NextResponse.json(
      { error: "Failed to fetch investments" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  try {
    const userId = new ObjectId(auth.user.userId);
    const body = await request.json();
    const {
      name,
      startDate,
      amount,
      type,
      isActive,
      autoFdInterest,
      currentValue,
      endDate,
      endAmount,
      description,
      subInvestments,
      interests,
    } = body;

    const trimmedName = typeof name === "string" ? name.trim() : "";
    const trimmedType = typeof type === "string" ? type.trim() : "";

    if (!trimmedName || !startDate || amount === undefined || amount === "" || !trimmedType) {
      return NextResponse.json(
        { error: "Name, start date, amount, and type are required" },
        { status: 400 }
      );
    }

    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      return NextResponse.json(
        { error: "Amount must be greater than 0" },
        { status: 400 }
      );
    }

    const parsedStartDate = new Date(startDate);
    if (isNaN(parsedStartDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid start date" },
        { status: 400 }
      );
    }

    const isFD = trimmedType.toUpperCase() === "FD" || trimmedType.toUpperCase() === "FIXED DEPOSIT";

    let parsedEndDate: Date | null = null;
    if (endDate) {
      const d = new Date(endDate);
      if (isNaN(d.getTime())) {
        return NextResponse.json(
          { error: "Invalid end date" },
          { status: 400 }
        );
      }
      parsedEndDate = d;
    }

    let parsedCurrentValue: number | null = null;
    if (currentValue !== undefined && currentValue !== null && String(currentValue).trim() !== "") {
      const cv = Number(currentValue);
      if (isNaN(cv) || cv < 0) {
        return NextResponse.json(
          { error: "Current value must be a valid non-negative number" },
          { status: 400 }
        );
      }
      parsedCurrentValue = cv;
    }

    let parsedEndAmount: number | null = null;
    if (endAmount !== undefined && endAmount !== null && String(endAmount).trim() !== "") {
      const n = Number(endAmount);
      if (isNaN(n) || n < 0) {
        return NextResponse.json(
          { error: "End amount must be a valid non-negative number" },
          { status: 400 }
        );
      }
      parsedEndAmount = n;
    }

    if (isFD && (!parsedEndDate || parsedEndAmount === null)) {
      return NextResponse.json(
        { error: "For Fixed Deposit investments, End Date and End Amount are required" },
        { status: 400 }
      );
    }

    const isPastEndDate = (() => {
      if (!parsedEndDate) return false;
      const now = new Date();
      const todayMid = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      const endMid = new Date(
        parsedEndDate.getFullYear(),
        parsedEndDate.getMonth(),
        parsedEndDate.getDate()
      ).getTime();
      return todayMid > endMid;
    })();

    const resolvedIsActive =
      typeof isActive === "boolean"
        ? isActive
        : !isPastEndDate;

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const investment = {
      userId,
      name: trimmedName,
      startDate: parsedStartDate,
      amount: numericAmount,
      type: trimmedType,
      isActive: resolvedIsActive,
      autoFdInterest: typeof autoFdInterest === "boolean" ? autoFdInterest : true,
      currentValue: parsedCurrentValue,
      endDate: parsedEndDate,
      endAmount: parsedEndAmount,
      description: typeof description === "string" ? description.trim() : "",
      subInvestments: sanitizeSubInvestments(subInvestments),
      interests: sanitizeInterests(interests),
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("investments").insertOne(investment);

    return NextResponse.json(
      {
        message: "Investment created successfully",
        investment: {
          ...investment,
          _id: result.insertedId,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating investment:", error);
    return NextResponse.json(
      { error: "Failed to create investment" },
      { status: 500 }
    );
  }
}
