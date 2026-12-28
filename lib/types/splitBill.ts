export type SplitType = "equal" | "itemized";
export type SplitBillStatus = "open" | "settled";

export type SplitBillShare = {
  id: string;
  user_id?: string | null;
  display_name: string;
  guest_name?: string;
  is_payer: boolean;
  amount_owed: number;
  is_paid: boolean;
  paid_at?: string | null;
  receiver_transaction_id?: string | null;
  payment_token?: string | null;
  payment_token_expires_at?: string | null;
  payment_token_used_at?: string | null;
  payment_method?: "transfer" | "cash" | "";
  verification_status?:
    | "none"
    | "pending_review"
    | "ocr_matched"
    | "ocr_mismatch"
    | "verified";
  verification_note?: string;
};

export type PublicSharePayment = {
  bill_title: string;
  bill_date: string;
  bill_description: string;
  paid_by_name: string;
  participant_name: string;
  amount_owed: number;
  currency: string;
  items: string[];
  is_paid: boolean;
  is_expired: boolean;
  is_used: boolean;
  expires_at?: string | null;
  payment_method?: string;
  verification_status?: string;
  verification_note?: string;
};

export type SplitBillItem = {
  id: string;
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
  assigned_names: string[];
};

export type SplitBill = {
  id: string;
  created_by_user_id: string;
  paid_by_user_id: string;
  paid_by_name: string;
  title: string;
  description: string;
  total_amount: number;
  tax_amount: number;
  service_amount: number;
  discount_amount: number;
  currency: string;
  split_type: SplitType;
  date: string;
  status: SplitBillStatus;
  expense_transaction_id?: string | null;
  shares: SplitBillShare[];
  items?: SplitBillItem[];
  created_at: string;
};

export type DebtorSummary = {
  name: string;
  amount: number;
};

export type SplitBillSummary = {
  open_count: number;
  settled_count: number;
  total_outstanding: number;
  total_collected: number;
  outstanding_by_debtor: DebtorSummary[];
};
