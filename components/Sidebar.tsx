'use client'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useTheme } from '@/lib/theme'
import { LayoutDashboard, ArrowLeftRight, BarChart2, Target, RefreshCw, LogOut, User, ChevronLeft, ChevronRight, Sun, Moon, PiggyBank } from 'lucide-react'
import { useState, useEffect } from 'react'

const NAV = [
  { href: '/', label: '대시보드', icon: LayoutDashboard },
  { href: '/transactions', label: '거래내역', icon: ArrowLeftRight },
  { href: '/analysis', label: '분석', icon: BarChart2 },
  { href: '/budget', label: '예산', icon: Target },
  { href: '/goals', label: '목표저축', icon: PiggyBank },
  { href: '/fixed', label: '고정지출', icon: RefreshCw },
]

export default function Sidebar({ email, username, name }: { email: string; username?: string; name?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { dark, toggle } = useTheme()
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

  return (
    <aside className={`${mini ? 'w-16' : 'w-56'} bg-white dark:bg-gray-900 border-r border-gray-100 dark:border-gray-800 flex flex-col h-full fixed left-0 top-0 shadow-sm transition-all duration-200 z-30 hidden md:flex`}>
      {/* 로고 */}
      <div className={`flex items-center border-b border-gray-100 dark:border-gray-800 ${mini ? 'justify-center px-0 py-5' : 'px-5 py-5 gap-2.5'}`}>
        <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-base shadow-sm flex-shrink-0">💰</div>
        {!mini && <span className="font-bold text-gray-900 dark:text-white text-lg tracking-tight">가계부</span>}
      </div>

      {/* 네비게이션 */}
      <nav className="flex-1 px-2 py-4 space-y-0.5">
        {NAV.map(({ href, label, icon: Icon }) => {
          const active = pathname === href
          return (
            <Link key={href} href={href} title={mini ? label : undefined}
              className={`flex items-center rounded-xl text-sm font-medium transition-all ${mini ? 'justify-center p-3' : 'gap-3 px-3 py-2.5'} ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white'
              }`}>
              <Icon size={18} />
              {!mini && label}
            </Link>
          )
        })}
      </nav>

      {/* 하단 영역 */}
      <div className="px-2 py-3 border-t border-gray-100 dark:border-gray-800 space-y-1">
        {/* 다크모드 토글 */}
        <button onClick={toggle} title={mini ? (dark ? '라이트모드' : '다크모드') : undefined}
          className={`flex items-center rounded-xl text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-gray-900 dark:hover:text-white w-full transition-colors ${mini ? 'justify-center p-3' : 'gap-3 px-3 py-2'}`}>
          {dark ? <Sun size={16} /> : <Moon size={16} />}
          {!mini && (dark ? '라이트 모드' : '다크 모드')}
        </button>

        {/* 유저 정보 */}
        {!mini && (
          <div className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-gray-800">
            <div className="w-7 h-7 bg-indigo-100 dark:bg-indigo-900 rounded-lg flex items-center justify-center flex-shrink-0">
              <User size={14} className="text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{name || username || email.split('@')[0]}</p>
              <p className="text-xs text-gray-400 truncate">@{username}</p>
            </div>
          </div>
        )}

        <button onClick={handleLogout} title={mini ? '로그아웃' : undefined}
          className={`flex items-center rounded-xl text-sm font-medium text-gray-400 hover:bg-red-50 dark:hover:bg-red-950 hover:text-red-500 w-full transition-colors ${mini ? 'justify-center p-3' : 'gap-3 px-3 py-2'}`}>
          <LogOut size={16} />
          {!mini && '로그아웃'}
        </button>
      </div>

      {/* 사이드바 토글 버튼 */}
      <button onClick={toggleMini}
        className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full flex items-center justify-center shadow-sm hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
        {mini ? <ChevronRight size={12} className="text-gray-500" /> : <ChevronLeft size={12} className="text-gray-500" />}
      </button>
    </aside>
  )
}
