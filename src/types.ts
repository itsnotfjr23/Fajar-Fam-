export type TransactionType = "pemasukan" | "pengeluaran";

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  notes: string;
}

export interface CategoryBudget {
  category: string;
  limit: number;
}

export interface GoogleUser {
  name: string;
  email: string;
  picture: string;
}

export interface AppSettings {
  theme: "dark";
  budgets: { [category: string]: number };
  googleClientId?: string;
  googleProfile?: GoogleUser;
}

export interface ChatMessage {
  id: string;
  sender: "user" | "bot";
  text: string;
  timestamp: Date;
  detectedTransaction?: {
    type: TransactionType;
    amount: number;
    category: string;
    notes: string;
    isTransaction: boolean;
    isSaved?: boolean;
  };
}
