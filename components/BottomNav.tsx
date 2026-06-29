'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, ArrowLeftRight, BarChart2, Target, RefreshCw } from 'lucide-react'

const NAV = [
  { href: '/', label: '홈', icon: LayoutDashboard },
  { href: '/transactions', label: '내역', icon: ArrowLeftRight },
  { href: '/analysis', label: '분석', icon: BarChart2 },
  { href: '/budget', label: '예산', icon: Target },
  { href: '/fixed', label: '고정', icon: RefreshCw },
]

export default function BottomNav() {
  const pathname = usePathname()
  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 flex md:hidden z-30 safe-area-pb">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href
        return (
          <Link key={href} href={href}
            className={`flex-1 flex flex-col items-center justify-center py-2.5 gap-0.5 transition-colors ${active ? 'text-indigo-600' : 'text-gray-400'}`}>
            <Icon size={22} strokeWidth={active ? 2.5 : 1.8} />
            <span className="text-xs font-medium">{label}</span>
            {active && <span className="w-1 h-1 rounded-full bg-indigo-600 absolute bottom-1.5" />}
          </Link>
        )
      })}
    </nav>
  )
}
