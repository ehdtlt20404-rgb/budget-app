'use client'
import { useState, useMemo } from 'react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts'
import { format, subMonths } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Transaction, Category } from '@/lib/types'

function fmtMoney(n: number) { return n >= 10000 ? `${Math.floor(n / 10000)}만` : `${n.toLocaleString()}` }

export default function AnalysisClient({ transactions, categories }: { transactions: Transaction[], categories: Category[] }) {
  const [tab, setTab] = useState<'monthly' | 'category' | 'compare'>('monthly')

  // 최근 6개월
  const months = useMemo(() => Array.from({ length: 6 }, (_, i) => format(subMonths(new Date(), 5 - i), 'yyyy-MM')), [])

  const monthlyData = useMemo(() => months.map(m => {
    const mTx = transactions.filter(t => t.date.startsWith(m))
    return {
      month: format(new Date(m + '-01'), 'M월', { locale: ko }),
      수입: mTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0),
      지출: mTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0),
    }
  }), [transactions, months])

  const currentMonth = format(new Date(), 'yyyy-MM')
  const currentTx = transactions.filter(t => t.date.startsWith(currentMonth))

  const categoryData = useMemo(() => {
    const map: Record<string, number> = {}
    currentTx.filter(t => t.type === 'expense').forEach(t => {
      const key = t.category_id ?? 'etc'
      map[key] = (map[key] ?? 0) + t.amount
    })
    return Object.entries(map).map(([id, value]) => {
      const cat = categories.find(c => c.id === id)
      return { name: `${cat?.icon ?? '💸'} ${cat?.name ?? '기타'}`, value, color: cat?.color ?? '#94a3b8' }
    }).sort((a, b) => b.value - a.value)
  }, [currentTx, categories])

  // 이번달 vs 저번달 비교
  const prevMonth = format(subMonths(new Date(), 1), 'yyyy-MM')
  const prevTx = transactions.filter(t => t.date.startsWith(prevMonth))
  const compareData = [
    { name: '수입', 이번달: currentTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0), 저번달: prevTx.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0) },
    { name: '지출', 이번달: currentTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0), 저번달: prevTx.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0) },
  ]

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">분석</h1>

      <div className="flex gap-2 mb-6">
        {([['monthly', '월별 추이'], ['category', '카테고리'], ['compare', '이번달 vs 저번달']] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${tab === key ? 'bg-indigo-600 text-white' : 'border border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
        {tab === 'monthly' && (
          <>
            <h2 className="font-bold text-gray-800 mb-4">최근 6개월 수입·지출</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData} barGap={4}>
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={fmtMoney} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => (Number(v)).toLocaleString() + '원'} />
                <Legend />
                <Bar dataKey="수입" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="지출" fill="#f87171" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </>
        )}

        {tab === 'category' && (
          <>
            <h2 className="font-bold text-gray-800 mb-4">이번 달 카테고리별 지출</h2>
            {categoryData.length === 0 ? (
              <p className="text-center text-gray-400 py-16">이번 달 지출 내역이 없어요</p>
            ) : (
              <div className="flex gap-8 items-center">
                <ResponsiveContainer width="50%" height={280}>
                  <PieChart>
                    <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} label={({ percent }) => `${((percent ?? 0) * 100).toFixed(0)}%`} labelLine={false}>
                      {categoryData.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(v) => (Number(v)).toLocaleString() + '원'} />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-2">
                  {categoryData.map((c, i) => (
                    <div key={i} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ background: c.color }} />
                        <span className="text-sm text-gray-700">{c.name}</span>
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{c.value.toLocaleString()}원</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {tab === 'compare' && (
          <>
            <h2 className="font-bold text-gray-800 mb-4">이번 달 vs 저번 달</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={compareData} barGap={8}>
                <XAxis dataKey="name" tick={{ fontSize: 13 }} />
                <YAxis tickFormatter={fmtMoney} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(v) => (Number(v)).toLocaleString() + '원'} />
                <Legend />
                <Bar dataKey="이번달" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="저번달" fill="#cbd5e1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {compareData.map(d => {
                const diff = d.이번달 - d.저번달
                return (
                  <div key={d.name} className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-500 mb-1">{d.name}</p>
                    <p className="text-lg font-bold text-gray-900">{d.이번달.toLocaleString()}원</p>
                    <p className={`text-xs mt-1 ${diff > 0 ? 'text-red-500' : 'text-emerald-600'}`}>
                      전월 대비 {diff > 0 ? '+' : ''}{diff.toLocaleString()}원
                    </p>
                  </div>
                )
              })}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
