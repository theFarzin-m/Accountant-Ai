export type TransactionType = "income" | "expense";
export interface Account {
  id: string;
  name: string;
  initial_balance: number;
  created_at?: string;
}
export interface Person {
  id: string;
  name: string;
  phone: string | null;
  opening_balance: number;
  note: string | null;
  created_at?: string;
}
export interface Transaction {
  id: string;
  title: string;
  amount: number;
  date: string;
  type: TransactionType;
  category: string;
  account_id: string;
  person_id: string | null;
  note: string | null;
  is_paid: boolean;
  created_at?: string;
}

export interface TransactionPayment {
  id: string; transaction_id: string; account_id: string; amount: number; date: string; note: string | null; created_at?: string;
}
export interface AccountTransfer {
  id: string; from_account_id: string; to_account_id: string; amount: number; date: string; note: string | null; created_at?: string;
}
