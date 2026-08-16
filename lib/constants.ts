export const CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Entertainment",
  "Healthcare",
  "Education",
  "Travel",
  "Groceries",
  "Other",
] as const;

export type Category =
  (typeof CATEGORIES)[number];