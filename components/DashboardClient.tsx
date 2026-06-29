'use client'
import { useState } from 'react'
import { format, getDaysInMonth, startOfMonth, getDay } from 'date-fns'
import { ko } from 'date-fns/locale'
import { TrendingUp, TrendingDown, Wallet, Plus, ChevronRight, AlertCircle } from 'lucide-react'
import { Transaction, Budget, Category } from '@/lib/types'
import TransactionModal from './TransactionModal'
import Link from 'next/link'

function fmtMoney(n: number) {
  if (n >= 100000000) return `${(n / 100000000).toFixed(1)}억`
  if (n >= 10000) return `${Math.floor(n / 10000)}만${n % 10000 > 0 ? ` ${(n % 10000).toLocaleString()}` : ''}`
  return n.toLocaleString()
}
function fmtFull(n: number) { return n.toLocaleString('ko-KR') + '원' }

interface Props {
  transactions: Transaction[]
  budgets: Budget[]
  categories: Category[]
  yearMonth: string
}

export default function DashboardClient({ transactions, budgets, categories, yearMonth }: Props) {
  const [showModal, setShowModal] = useState(false)

  const income = transactions.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const expense = transactions.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
  const balance = income - expense
  const savingRate = income > 0 ? Math.round((balance / income) * 100) : 0

  // 카테고리별 지출
  const categoryExpense: Record<string, number> = {}
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const key = t.category_id ?? 'etc'
    categoryExpense[key] = (categoryExpense[key] ?? 0) + t.amount
  })

  const expenseCategories = categories
    .filter(c => c.type === 'expense')
    .map(c => ({ ...c, spent: categoryExpense[c.id] ?? 0 }))
    .filter(c => c.spent > 0)
    .sort((a, b) => b.spent - a.spent)

  // 초과 예산
  const overBudgets = budgets.filter(b => (categoryExpense[b.category_id] ?? 0) > b.amount)

  // 날짜별 지출 (달력용)
  const dayExpense: Record<number, number> = {}
  transactions.filter(t => t.type === 'expense').forEach(t => {
    const day = parseInt(t.date.split('-')[2])
    dayExpense[day] = (dayExpense[day] ?? 0) + t.amount
  })
  const maxDay = Math.max(...Object.values(dayExpense), 1)

  const title = format(new Date(yearMonth + '-01'), 'yyyy년 M월', { locale: ko })
  const daysInMonth = getDaysInMonth(new Date(yearMonth + '-01'))
  const startDay = getDay(startOfMonth(new Date(yearMonth + '-01')))

  return (
    <div className="p-6 max-w-5xl mx-auto">
      {/* 헤더 */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
          <p className="text-sm text-gray-400 mt-0.5">이번 달 가계부 현황</p>
        </div>
        <button onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200">
          <Plus size={16} /> 내역 추가
        </button>
      </div>

      {/* 예산 초과 경고 */}
      {overBudgets.length > 0 && (
        <div className="flex items-center gap-2.5 bg-red-50 border border-red-200 rounded-2xl px-4 py-3 mb-5">
          <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
          <p className="text-sm text-red-600 font-medium">
            {overBudgets.map(b => (b.categories as any)?.name).join(', ')} 예산을 초과했습니다
          </p>
        </div>
      )}

      {/* 요약 카드 */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: '총 수입', value: income, icon: TrendingUp, color: 'text-emerald-600', bg: 'bg-emerald-50', border: 'border-emerald-100', sign: '+' },
          { label: '총 지출', value: expense, icon: TrendingDown, color: 'text-red-500', bg: 'bg-red-50', border: 'border-red-100', sign: '-' },
          { label: '잔액', value: Math.abs(balance), icon: Wallet, color: balance >= 0 ? 'text-indigo-600' : 'text-red-500', bg: 'bg-indigo-50', border: 'border-indigo-100', sign: balance >= 0 ? '' : '-' },
          { label: '저축률', value: savingRate, icon: TrendingUp, color: savingRate >= 20 ? 'text-emerald-600' : savingRate >= 0 ? 'text-amber-500' : 'text-red-500', bg: 'bg-amber-50', border: 'border-amber-100', sign: '', isPercent: true },
        ].map(({ label, value, icon: Icon, color, bg, border, sign, isPercent }) => (
          <div key={label} className={`bg-white rounded-2xl p-4 shadow-sm border ${border}`}>
            <div className={`inline-flex p-2 rounded-xl ${bg} mb-3`}>
              <Icon size={16} className={color} />
            </div>
            <p className="text-xs text-gray-400 font-medium">{label}</p>
            <p className={`text-xl font-bold mt-1 ${color}`}>
              {isPercent ? `${value}%` : `${sign}${fmtMoney(value)}원`}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-5 gap-4 mb-4">
        {/* 카테고리별 지출 */}
        <div className="col-span-2 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800 text-sm">카테고리별 지출</h2>
            <Link href="/analysis" className="text-xs text-indigo-500 flex items-center gap-0.5 hover:underline">자세히 <ChevronRight size={12} /></Link>
          </div>
          {expenseCategories.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-8">이번 달 지출 내역이 없어요</p>
          ) : (
            <div className="space-y-3">
              {expenseCategories.slice(0, 6).map(c => (
                <div key={c.id}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-gray-600">{c.icon} {c.name}</span>
                    <span className="text-xs font-bold text-gray-800">{fmtFull(c.spent)}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min(100, (c.spent / expense) * 100)}%`, background: c.color }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 지출 달력 */}
        <div className="col-span-3 bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h2 className="font-bold text-gray-800 text-sm mb-3">지출 달력</h2>
          <div className="grid grid-cols-7 gap-1 text-center">
            {['일', '월', '화', '수', '목', '금', '토'].map(d => (
              <div key={d} className="text-xs text-gray-400 pb-1">{d}</div>
            ))}
            {Array.from({ length: startDay }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: daysInMonth }, (_, i) => i + 1).map(day => {
              const amt = dayExpense[day] ?? 0
              const intensity = amt > 0 ? Math.min(1, amt / maxDay) : 0
              const isToday = day === new Date().getDate() && yearMonth === format(new Date(), 'yyyy-MM')
              return (
                <div key={day} className="flex flex-col items-center gap-0.5">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-medium transition-colors ${isToday ? 'bg-indigo-600 text-white' : amt > 0 ? 'text-gray-700' : 'text-gray-400'}`}
                    style={amt > 0 && !isToday ? { background: `rgba(239,68,68,${0.1 + intensity * 0.5})` } : undefined}>
                    {day}
                  </div>
                  {amt > 0 && <div className="text-gray-400" style={{ fontSize: 8 }}>{fmtMoney(amt)}</div>}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* 최근 거래내역 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800 text-sm">최근 거래내역</h2>
            <Link href="/transactions" className="text-xs text-indigo-500 flex items-center gap-0.5 hover:underline">전체 <ChevronRight size={12} /></Link>
          </div>
          {transactions.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-2xl mb-2">📭</p>
              <p className="text-xs text-gray-400">거래 내역이 없어요</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {transactions.slice(0, 7).map(t => (
                <div key={t.id} className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center text-base">{(t.categories as any)?.icon ?? '💸'}</div>
                    <div>
                      <p className="text-xs font-semibold text-gray-800">{t.description || (t.categories as any)?.name || '-'}</p>
                      <p className="text-xs text-gray-400">{format(new Date(t.date), 'M/d (EEE)', { locale: ko })}</p>
                    </div>
                  </div>
                  <span className={`text-sm font-bold ${t.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {t.type === 'income' ? '+' : '-'}{fmtMoney(t.amount)}원
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 예산 현황 */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-800 text-sm">예산 현황</h2>
            <Link href="/budget" className="text-xs text-indigo-500 flex items-center gap-0.5 hover:underline">설정 <ChevronRight size={12} /></Link>
          </div>
          {budgets.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-2xl mb-2">🎯</p>
              <p className="text-xs text-gray-400 mb-3">예산을 설정해보세요</p>
              <Link href="/budget" className="text-xs text-indigo-600 font-medium hover:underline">예산 추가하기 →</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {budgets.map(b => {
                const cat = b.categories as any
                const spent = categoryExpense[b.category_id] ?? 0
                const pct = Math.min(100, Math.round((spent / b.amount) * 100))
                const over = spent > b.amount
                return (
                  <div key={b.id}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-600">{cat?.icon} {cat?.name}</span>
                      <span className={`text-xs font-semibold ${over ? 'text-red-500' : 'text-gray-500'}`}>
                        {pct}%
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: over ? '#ef4444' : cat?.color ?? '#6366f1' }} />
                    </div>
                    {over && <p className="text-xs text-red-500 mt-0.5">초과 {fmtFull(spent - b.amount)}</p>}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <TransactionModal categories={categories} onClose={() => setShowModal(false)} onSave={() => { setShowModal(false); window.location.reload() }} />
      )}
    </div>
  )
}
