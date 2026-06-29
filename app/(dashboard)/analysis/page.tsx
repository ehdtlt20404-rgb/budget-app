import { createClient } from '@/lib/supabase/server'
import AnalysisClient from '@/components/AnalysisClient'

export default async function AnalysisPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: transactions }, { data: categories }] = await Promise.all([
    supabase.from('transactions').select('*, categories(*)').eq('user_id', user!.id).order('date'),
    supabase.from('categories').select('*').eq('user_id', user!.id),
  ])

  return <AnalysisClient transactions={transactions ?? []} categories={categories ?? []} />
}
