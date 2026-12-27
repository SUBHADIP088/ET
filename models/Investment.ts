import mongoose, { Schema, Document } from "mongoose";

export type EntryOperation = "add" | "subtract";

export interface IInvestmentEntry {
  _id?: string;
  operation: EntryOperation;
  amount: number;
  date: Date;
  isDone: boolean;
}

export interface IInvestment extends Document {
  name: string;
  startDate: Date;
  amount: number;
  type: string;
  isActive: boolean;
  autoFdInterest: boolean;
  currentValue?: number | null;
  endDate?: Date | null;
  endAmount?: number | null;
  description?: string;
  subInvestments: IInvestmentEntry[];
  interests: IInvestmentEntry[];
  createdAt: Date;
  updatedAt: Date;
}

const SubInvestmentEntrySchema = new Schema(
  {
    operation: {
      type: String,
      enum: ["add", "subtract"],
      required: true,
      default: "add",
    },
    amount: {
      type: Number,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    isDone: {
      type: Boolean,
      default: true,
    },
  },
  {
    _id: true,
  }
);

const InterestEntrySchema = new Schema(
  {
    operation: {
      type: String,
      enum: ["add", "subtract"],
      required: true,
      default: "add",
    },
    amount: {
      type: Number,
      required: true,
    },
    date: {
      type: Date,
      required: true,
    },
    isDone: {
      type: Boolean,
      default: true,
    },
  },
  {
    _id: true,
  }
);

const InvestmentSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    startDate: {
      type: Date,
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    type: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    autoFdInterest: {
      type: Boolean,
      default: true,
    },
    currentValue: {
      type: Number,
      default: null,
      min: 0,
    },
    endDate: {
      type: Date,
      default: null,
    },
    endAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    subInvestments: {
      type: [SubInvestmentEntrySchema],
      default: [],
    },
    interests: {
      type: [InterestEntrySchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

InvestmentSchema.index({ startDate: -1 });
InvestmentSchema.index({ type: 1 });
InvestmentSchema.index({ isActive: 1 });
InvestmentSchema.index({ name: 1 });

export default mongoose.models.Investment ||
  mongoose.model<IInvestment>("Investment", InvestmentSchema);
