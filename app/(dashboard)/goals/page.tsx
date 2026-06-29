import { createClient } from '@/lib/supabase/server'
import GoalsClient from '@/components/GoalsClient'

export default async function GoalsPage() {
  const supabase = await createClient()
  const { data: goals } = await supabase
    .from('savings_goals')
    .select('*')
    .order('created_at', { ascending: false })

  return <GoalsClient goals={goals ?? []} />
}
