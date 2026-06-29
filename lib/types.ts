export type TransactionType = 'income' | 'expense'

export interface Category {
  id: string
  user_id: string
  name: string
  type: TransactionType
  color: string
  icon: string
  created_at: string
}

export interface Transaction {
  id: string
  user_id: string
  type: TransactionType
  amount: number
  category_id: string | null
  description: string | null
  memo: string | null
  date: string
  is_fixed: boolean
  receipt_url: string | null
  created_at: string
  categories?: Category
}

export interface Budget {
  id: string
  user_id: string
  category_id: string
  amount: number
  year_month: string
  created_at: string
  categories?: Category
}

export interface FixedExpense {
  id: string
  user_id: string
  type: TransactionType
  amount: number
  category_id: string | null
  description: string
  day_of_month: number
  is_active: boolean
  created_at: string
  categories?: Category
}

export interface SavingsGoal {
  id: string
  user_id: string
  title: string
  target_amount: number
  current_amount: number
  emoji: string
  deadline: string | null
  created_at: string
}
