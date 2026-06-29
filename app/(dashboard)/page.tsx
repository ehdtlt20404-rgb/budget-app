import { createClient } from '@/lib/supabase/server'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import DashboardClient from '@/components/DashboardClient'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const yearMonth = format(new Date(), 'yyyy-MM')

  const [{ data: transactions }, { data: budgets }, { data: categories }] = await Promise.all([
    supabase.from('transactions').select('*, categories(*)').eq('user_id', user!.id)
      .gte('date', `${yearMonth}-01`).lte('date', `${yearMonth}-31`).order('date', { ascending: false }),
    supabase.from('budgets').select('*, categories(*)').eq('user_id', user!.id).eq('year_month', yearMonth),
    supabase.from('categories').select('*').eq('user_id', user!.id),
  ])

  return (
    <DashboardClient
      transactions={transactions ?? []}
      budgets={budgets ?? []}
      categories={categories ?? []}
      yearMonth={yearMonth}
    />
  )
}
