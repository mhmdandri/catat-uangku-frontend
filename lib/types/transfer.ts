import type { Transaction } from "./transaction";

export interface TransferRequest {
  from_account_id: string;
  to_account_id: string;
  category_id?: string;
  title: string;
  total_amount: number;
  description?: string;
  date?: string; // ISO 8601, optional
}

export interface TransferResponse {
  expense_transaction: Transaction;
  income_transaction: Transaction;
}
