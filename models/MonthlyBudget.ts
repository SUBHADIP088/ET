import mongoose, { Schema, Document } from "mongoose";

export interface IWeeklyBudget {
  weekNumber: number;
  startDate: Date;
  endDate: Date;
  budget: number;
}

export interface IMonthlyBudget extends Document {
  month: number;
  year: number;
  salary: number;
  weeks: IWeeklyBudget[];
  createdAt: Date;
  updatedAt: Date;
}

const WeeklyBudgetSchema = new Schema(
  {
    weekNumber: {
      type: Number,
      required: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    budget: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  {
    _id: false,
  }
);

const MonthlyBudgetSchema = new Schema(
  {
    month: {
      type: Number,
      required: true,
    },

    year: {
      type: Number,
      required: true,
    },

    salary: {
      type: Number,
      required: true,
      min: 0,
    },

    weeks: {
      type: [WeeklyBudgetSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

MonthlyBudgetSchema.index(
  { year: 1, month: 1 },
  { unique: true }
);

export default mongoose.models.MonthlyBudget ||
  mongoose.model<IMonthlyBudget>(
    "MonthlyBudget",
    MonthlyBudgetSchema
  );