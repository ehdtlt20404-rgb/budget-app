'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { LayoutDashboard, ArrowLeftRight, BarChart2, Target, RefreshCw, LogOut, User, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState, useEffect } from 'react'

const NAV = [
  { href: '/', label: '대시보드', icon: LayoutDashboard },
  { href: '/transactions', label: '거래내역', icon: ArrowLeftRight },
  { href: '/analysis', label: '분석', icon: BarChart2 },
  { href: '/budget', label: '예산', icon: Target },
  { href: '/fixed', label: '고정지출', icon: RefreshCw },
]

export default function Sidebar({ email, username }: { email: string; username?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mini, setMini] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('sidebar-mini')
    if (saved === 'true') setMini(true)
  }, [])

  function toggleMini() {
    const next = !mini
    setMini(next)
    localStorage.setItem('sidebar-mini', String(next))
  }

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  const w = mini ? 'w-16' : 'w-56'

  return (
    <aside className={`${w} bg-white border-r border-gray-100 flex flex-col h-full fixed left-0 top-0 shadow-sm transition-all duration-200 z-30 hidden md:flex`}>
      {/* 로고 */}
      <div className={`flex items-center border-b border-gray-100 ${mini ? 'justify-center px-0 py-5' : 'px-5 py-5 gap-2.5'}`}>
        <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-base shadow-sm flex-shrink-0">💰</div>
        {!mini && <span className="font-bold text-gray-900 text-lg tracking-tight">가계부</span>}
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 px-2 py-4 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href} title={mini ? label : undefined}
              className={`flex items-center rounded-xl text-sm font-medium transition-all ${mini ? 'justify-center p-3' : 'gap-3 px-3 py-2.5'} ${
                active ? 'bg-indigo-600 text-white shadow-sm' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
              }`}>
              <Icon size={18} />
              {!mini && label}
            </Link>
          )
        })}
      </nav>

      {/* 유저 영역 */}
      <div className="px-2 py-3 border-t border-gray-100">
        {!mini && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-50 mb-2">
            <div className="w-7 h-7 bg-indigo-100 rounded-lg flex items-center justify-center flex-shrink-0">
              <User size={14} className="text-indigo-600" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">{username || email.split('@')[0]}</p>
              <p className="text-xs text-gray-400 truncate">{email}</p>
            </div>
          </div>
        )}
        <button onClick={handleLogout} title={mini ? '로그아웃' : undefined}
          className={`flex items-center rounded-xl text-sm font-medium text-gray-400 hover:bg-red-50 hover:text-red-500 w-full transition-colors ${mini ? 'justify-center p-3' : 'gap-3 px-3 py-2'}`}>
          <LogOut size={16} />
          {!mini && '로그아웃'}
        </button>
      </div>

      {/* 토글 버튼 */}
      <button onClick={toggleMini}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white border border-gray-200 rounded-full flex items-center justify-center shadow-sm hover:bg-gray-50 transition-colors">
        {mini ? <ChevronRight size={12} className="text-gray-500" /> : <ChevronLeft size={12} className="text-gray-500" />}
      </button>
    </aside>
  )
}
