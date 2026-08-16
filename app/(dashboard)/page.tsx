import SummaryCards from "@/components/dashboard/SummaryCards";
import RecentTransactions from "@/components/dashboard/RecentTransactions";

interface Expense {
  _id: string;
  title: string;
  amount: number;
  category: string;
  date: string;
}

interface DashboardData {
  totalIncome: number;
  totalExpense: number;
  balance: number;
  recentExpenses: Expense[];
}

async function getDashboardData(): Promise<DashboardData> {
  // Use the Render URL or environment variable if available, otherwise fallback to localhost for development
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:3000";
  
  const response = await fetch(`${baseUrl}/api/dashboard`, {
    cache: "no-store",
  });
  
  if (!response.ok) throw new Error("Failed to fetch dashboard data");
  return response.json();
}

export default async function DashboardPage() {
  const data = await getDashboardData();
  
  return (
    <div className="space-y-7 p-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
          Dashboard
        </h1>
        <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-400">
          Here&lsquo;s an overview of your finances.
        </p>
      </div>
      
      <SummaryCards
        totalIncome={data.totalIncome}
        totalExpense={data.totalExpense}
        balance={data.balance}
      />
      
      <RecentTransactions expenses={data.recentExpenses} />
    </div>
  );
}