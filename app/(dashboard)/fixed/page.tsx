import { createClient } from '@/lib/supabase/server'
import FixedClient from '@/components/FixedClient'

export default async function FixedPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: fixed }, { data: categories }] = await Promise.all([
    supabase.from('fixed_expenses').select('*, categories(*)').eq('user_id', user!.id).order('day_of_month'),
    supabase.from('categories').select('*').eq('user_id', user!.id),
  ])

  return <FixedClient fixed={fixed ?? []} categories={categories ?? []} />
}
