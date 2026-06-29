import { createClient } from '@/lib/supabase/server'
import BudgetClient from '@/components/BudgetClient'
import { format } from 'date-fns'

export default async function BudgetPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const yearMonth = format(new Date(), 'yyyy-MM')

  const [{ data: budgets }, { data: categories }, { data: transactions }] = await Promise.all([
    supabase.from('budgets').select('*, categories(*)').eq('user_id', user!.id).eq('year_month', yearMonth),
    supabase.from('categories').select('*').eq('user_id', user!.id).eq('type', 'expense'),
    supabase.from('transactions').select('*').eq('user_id', user!.id).eq('type', 'expense').gte('date', `${yearMonth}-01`).lte('date', `${yearMonth}-31`),
  ])

  return <BudgetClient budgets={budgets ?? []} categories={categories ?? []} transactions={transactions ?? []} yearMonth={yearMonth} />
}
