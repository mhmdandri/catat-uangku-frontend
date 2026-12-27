import type { Account, Summary as AccountSummary } from "./account";
import type { Transaction } from "./transaction";
import type { PeriodInfo } from "../periodHelpers";

export type CurrentMonthSummary = {
  total_income: number;
  total_expense: number;
  net_cashflow: number;
  transaction_count: number;
};

export type MonthlyCashflowPoint = {
  year: number;
  month: number;
  label: string;
  start_date?: string;
  end_date?: string;
  income: number;
  expense: number;
};

export type CategoryExpensePoint = {
  category_id: string;
  name: string;
  color: string;
  icon: string;
  amount: number;
};

export type DashboardSummaryData = {
  period?: PeriodInfo;
  accounts_summary: AccountSummary[];
  accounts: Account[];
  current_month: CurrentMonthSummary;
  monthly_cashflow: MonthlyCashflowPoint[];
  expense_by_category: CategoryExpensePoint[];
  recent_transactions: Transaction[];
};

export type DashboardSummaryResponse = {
  data: DashboardSummaryData;
};
