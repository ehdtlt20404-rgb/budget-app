import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Sidebar from '@/components/Sidebar'
import BottomNav from '@/components/BottomNav'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('username').eq('id', user.id).single()

  return (
    <div className="flex h-full">
      <Sidebar email={user.email ?? ''} username={profile?.username} />
      <main className="flex-1 min-h-screen overflow-auto bg-gray-50 pb-16 md:pb-0 md:pl-56 transition-all duration-200">
        {children}
      </main>
      <BottomNav />
    </div>
  )
}
