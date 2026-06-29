import { createClient } from '@/lib/supabase/server'
import TransactionsClient from '@/components/TransactionsClient'

export default async function TransactionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: transactions }, { data: categories }] = await Promise.all([
    supabase.from('transactions').select('*, categories(*)').eq('user_id', user!.id).order('date', { ascending: false }).order('created_at', { ascending: false }),
    supabase.from('categories').select('*').eq('user_id', user!.id),
  ])

  return <TransactionsClient transactions={transactions ?? []} categories={categories ?? []} />
}
