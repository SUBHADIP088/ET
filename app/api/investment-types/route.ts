import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "@/lib/mongodb";

const DB_NAME = process.env.MONGODB_DB || "expense_tracker";
const DEFAULT_TYPES = [
  "Fixed Deposit",
  "Recurring Deposit",
  "Stocks",
  "Bond",
  "Gold",
];

export async function GET() {
  try {
    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection("investment_types");

    // Upgrade legacy short names to full forms if present
    await collection.updateMany(
      { name: { $regex: /^FD$/i } },
      { $set: { name: "Fixed Deposit" } }
    );
    await collection.updateMany(
      { name: { $regex: /^RD$/i } },
      { $set: { name: "Recurring Deposit" } }
    );

    let types = await collection.find({}).sort({ createdAt: 1, name: 1 }).toArray();

    if (types.length === 0) {
      const now = new Date();
      const seedDocs = DEFAULT_TYPES.map((name) => ({
        name,
        createdAt: now,
      }));
      await collection.insertMany(seedDocs);
      types = await collection.find({}).sort({ createdAt: 1, name: 1 }).toArray();
    }

    return NextResponse.json(types);
  } catch (error) {
    console.error("Error fetching investment types:", error);
    return NextResponse.json(
      { error: "Failed to fetch investment types" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawName = typeof body?.name === "string" ? body.name.trim() : "";

    if (!rawName) {
      return NextResponse.json(
        { error: "Investment type name is required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection("investment_types");

    const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const existing = await collection.findOne({
      name: { $regex: new RegExp(`^${escaped}$`, "i") },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This investment type already exists" },
        { status: 409 }
      );
    }

    const doc = {
      name: rawName,
      createdAt: new Date(),
    };

    const result = await collection.insertOne(doc);

    return NextResponse.json(
      {
        message: "Investment type added",
        type: { ...doc, _id: result.insertedId },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error adding investment type:", error);
    return NextResponse.json(
      { error: "Failed to add investment type" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const name = searchParams.get("name");

    if (!id && !name) {
      return NextResponse.json(
        { error: "Type id or name is required" },
        { status: 400 }
      );
    }

    const client = await clientPromise;
    const db = client.db(DB_NAME);
    const collection = db.collection("investment_types");

    let filter: Record<string, unknown>;
    if (id && ObjectId.isValid(id)) {
      filter = { _id: new ObjectId(id) };
    } else if (name) {
      filter = { name: name.trim() };
    } else {
      return NextResponse.json(
        { error: "Invalid type identifier" },
        { status: 400 }
      );
    }

    const result = await collection.deleteOne(filter);

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { error: "Investment type not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ message: "Investment type deleted" });
  } catch (error) {
    console.error("Error deleting investment type:", error);
    return NextResponse.json(
      { error: "Failed to delete investment type" },
      { status: 500 }
    );
  }
}
