import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";
import { requireAuth } from "@/lib/auth";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";

interface Params {
  params: Promise<{ id: string }>;
}

interface RawEntry {
  _id?: string;
  operation?: string;
  amount?: number | string;
  date?: string;
  isDone?: boolean;
}

function sanitizeSubInvestments(entries: unknown) {
  if (!Array.isArray(entries)) return undefined;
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
  if (!Array.isArray(entries)) return undefined;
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

export async function GET(request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = new ObjectId(auth.user.userId);

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid investment ID" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const investment = await db
      .collection("investments")
      .findOne({ _id: new ObjectId(id), userId });

    if (!investment) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    return NextResponse.json(investment);
  } catch (error) {
    console.error("Error fetching investment:", error);
    return NextResponse.json(
      { error: "Failed to fetch investment" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = new ObjectId(auth.user.userId);

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid investment ID" }, { status: 400 });
    }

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
      return NextResponse.json({ error: "Invalid start date" }, { status: 400 });
    }

    const isFD = trimmedType.toUpperCase() === "FD" || trimmedType.toUpperCase() === "FIXED DEPOSIT";

    let parsedEndDate: Date | null = null;
    if (endDate) {
      const d = new Date(endDate);
      if (isNaN(d.getTime())) {
        return NextResponse.json({ error: "Invalid end date" }, { status: 400 });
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

    const updateDoc: Record<string, unknown> = {
      name: trimmedName,
      startDate: parsedStartDate,
      amount: numericAmount,
      type: trimmedType,
      currentValue: parsedCurrentValue,
      endDate: parsedEndDate,
      endAmount: parsedEndAmount,
      description: typeof description === "string" ? description.trim() : "",
      updatedAt: new Date(),
    };

    if (typeof isActive === "boolean") {
      updateDoc.isActive = isActive;
    }

    if (typeof autoFdInterest === "boolean") {
      updateDoc.autoFdInterest = autoFdInterest;
    }

    const sanitizedSubs = sanitizeSubInvestments(subInvestments);
    if (sanitizedSubs !== undefined) {
      updateDoc.subInvestments = sanitizedSubs;
    }

    const sanitizedInterests = sanitizeInterests(interests);
    if (sanitizedInterests !== undefined) {
      updateDoc.interests = sanitizedInterests;
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const result = await db
      .collection("investments")
      .updateOne({ _id: new ObjectId(id), userId }, { $set: updateDoc });

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    const updated = await db
      .collection("investments")
      .findOne({ _id: new ObjectId(id), userId });

    return NextResponse.json({
      message: "Investment updated successfully",
      investment: updated,
    });
  } catch (error) {
    console.error("Error updating investment:", error);
    return NextResponse.json(
      { error: "Failed to update investment" },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = new ObjectId(auth.user.userId);

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid investment ID" }, { status: 400 });
    }

    const body = await request.json();
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection("investments");

    // 1-click toggle for an individual sub-investment or interest entry's isDone flag
    if (
      body?.toggleEntry &&
      (body.toggleEntry.kind === "sub" || body.toggleEntry.kind === "interest") &&
      typeof body.toggleEntry.entryId === "string" &&
      typeof body.toggleEntry.isDone === "boolean"
    ) {
      const arrayField =
        body.toggleEntry.kind === "sub" ? "subInvestments" : "interests";
      const existing = await collection.findOne({ _id: new ObjectId(id), userId });
      if (!existing) {
        return NextResponse.json({ error: "Investment not found" }, { status: 404 });
      }

      const list = Array.isArray(existing[arrayField]) ? existing[arrayField] : [];
      const updatedList = list.map((entry: RawEntry) =>
        String(entry._id) === body.toggleEntry.entryId
          ? { ...entry, isDone: body.toggleEntry.isDone }
          : entry
      );

      await collection.updateOne(
        { _id: new ObjectId(id), userId },
        { $set: { [arrayField]: updatedList, updatedAt: new Date() } }
      );

      const updated = await collection.findOne({ _id: new ObjectId(id), userId });
      return NextResponse.json({
        message: "Entry status updated",
        investment: updated,
      });
    }

    const patchFields: Record<string, unknown> = {};

    if (typeof body?.isActive === "boolean") {
      patchFields.isActive = body.isActive;
    }
    if (typeof body?.autoFdInterest === "boolean") {
      patchFields.autoFdInterest = body.autoFdInterest;
    }

    if (Object.keys(patchFields).length === 0) {
      return NextResponse.json(
        { error: "Provide isActive, autoFdInterest, or toggleEntry" },
        { status: 400 }
      );
    }

    patchFields.updatedAt = new Date();

    const result = await collection.updateOne(
      { _id: new ObjectId(id), userId },
      { $set: patchFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    const updated = await collection.findOne({ _id: new ObjectId(id), userId });

    return NextResponse.json({
      message: "Investment updated",
      investment: updated,
    });
  } catch (error) {
    console.error("Error patching investment:", error);
    return NextResponse.json(
      { error: "Failed to update investment" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: Params) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const userId = new ObjectId(auth.user.userId);

  try {
    const { id } = await params;
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ error: "Invalid investment ID" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);

    const result = await db
      .collection("investments")
      .deleteOne({ _id: new ObjectId(id), userId });

    if (result.deletedCount === 0) {
      return NextResponse.json({ error: "Investment not found" }, { status: 404 });
    }

    return NextResponse.json({ message: "Investment deleted successfully" });
  } catch (error) {
    console.error("Error deleting investment:", error);
    return NextResponse.json(
      { error: "Failed to delete investment" },
      { status: 500 }
    );
  }
}
