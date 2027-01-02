import type { Transaction } from "./transaction";

export type ReportPeriod = {
  start_date: string;
  end_date: string;
  label: string;
  start_day?: number;
};

export type ReportAvailability = {
  has_personal_transactions: boolean;
  has_group_transactions: boolean;
  has_groups: boolean;
};

export type ReportSummary = {
  total_income: number;
  total_expense: number;
  net_cashflow: number;
  saving_rate: number;
  transaction_count: number;
  total_balance: number;
  currency: string;
  account_count: number;
};

export type CategoryBreakdownItem = {
  category_id: string;
  name: string;
  type: "income" | "expense";
  color: string;
  icon: string;
  amount: number;
  percentage: number;
  transaction_count: number;
};

export type AccountReportItem = {
  id: string;
  name: string;
  type: string;
  provider_code?: string | null;
  currency: string;
  balance: number;
  income: number;
  expense: number;
};

export type MemberBreakdownItem = {
  user_id: string;
  name: string;
  email: string;
  role: string;
  total_income: number;
  total_expense: number;
  net_contribution: number;
  transaction_count: number;
};

export type MonthlyTrendPoint = {
  year: number;
  month: number;
  label: string;
  start_date?: string;
  end_date?: string;
  income: number;
  expense: number;
  net: number;
};

export type PersonalReport = {
  period?: ReportPeriod;
  summary: ReportSummary;
  monthly_trend: MonthlyTrendPoint[];
  expense_by_category: CategoryBreakdownItem[];
  income_by_category: CategoryBreakdownItem[];
  accounts: AccountReportItem[];
  transactions: Transaction[];
};

export type GroupReport = {
  group_id: string;
  group_name: string;
  group_type: string;
  role: string;
  member_count: number;
  period?: ReportPeriod;
  summary: ReportSummary;
  monthly_trend: MonthlyTrendPoint[];
  expense_by_category: CategoryBreakdownItem[];
  income_by_category: CategoryBreakdownItem[];
  accounts: AccountReportItem[];
  member_breakdown: MemberBreakdownItem[];
  transactions: Transaction[];
};

export type FinancialReportData = {
  period: ReportPeriod;
  availability: ReportAvailability;
  personal?: PersonalReport | null;
  groups: GroupReport[];
};

export type FinancialReportResponse = {
  data: FinancialReportData;
};
