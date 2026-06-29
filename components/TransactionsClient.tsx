'use client'
import { useState, useMemo } from 'react'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'
import { Plus, Trash2, Pencil, Upload, Search, X } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Transaction, Category } from '@/lib/types'
import TransactionModal from './TransactionModal'
import CsvImportModal from './CsvImportModal'

function fmtMoney(n: number) { return n.toLocaleString('ko-KR') + '원' }

export default function TransactionsClient({ transactions: initial, categories }: { transactions: Transaction[], categories: Category[] }) {
  const [transactions, setTransactions] = useState(initial)
  const [showModal, setShowModal] = useState(false)
  const [showCsv, setShowCsv] = useState(false)
  const [editing, setEditing] = useState<Transaction | null>(null)
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all')
  const [filterMonth, setFilterMonth] = useState('')
  const [search, setSearch] = useState('')

  async function reload() {
    const supabase = createClient()
    const { data } = await supabase.from('transactions').select('*, categories(*)').order('date', { ascending: false }).order('created_at', { ascending: false })
    setTransactions(data ?? [])
  }

  async function handleDelete(id: string) {
    if (!confirm('삭제하시겠습니까?')) return
    const supabase = createClient()
    await supabase.from('transactions').delete().eq('id', id)
    setTransactions(prev => prev.filter(t => t.id !== id))
  }

  const filtered = useMemo(() => transactions.filter(t => {
    if (filterType !== 'all' && t.type !== filterType) return false
    if (filterMonth && !t.date.startsWith(filterMonth)) return false
    if (search) {
      const q = search.toLowerCase()
      const catName = ((t.categories as any)?.name ?? '').toLowerCase()
      const desc = (t.description ?? '').toLowerCase()
      const memo = (t.memo ?? '').toLowerCase()
      if (!catName.includes(q) && !desc.includes(q) && !memo.includes(q)) return false
    }
    return true
  }), [transactions, filterType, filterMonth, search])

  const grouped = useMemo(() => {
    const map: Record<string, Transaction[]> = {}
    filtered.forEach(t => { (map[t.date] = map[t.date] ?? []).push(t) })
    return Object.entries(map).sort(([a], [b]) => b.localeCompare(a))
  }, [filtered])

  const totalIncome = filtered.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
  const totalExpense = filtered.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">거래내역</h1>
        <div className="flex gap-2">
          <button onClick={() => setShowCsv(true)} className="flex items-center gap-2 px-3 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm hover:bg-gray-50">
            <Upload size={15} /> CSV 가져오기
          </button>
          <button onClick={() => { setEditing(null); setShowModal(true) }} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700">
            <Plus size={16} /> 추가
          </button>
        </div>
      </div>

      {/* 검색 */}
      <div className="relative mb-4">
        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="카테고리, 내용, 메모 검색..."
          className="w-full pl-9 pr-8 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white"
        />
        {search && (
          <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
            <X size={14} />
          </button>
        )}
      </div>

      {/* 필터 */}
      <div className="flex gap-3 mb-4">
        <div className="flex rounded-xl overflow-hidden border border-gray-200 text-sm">
          {(['all', 'income', 'expense'] as const).map(t => (
            <button key={t} onClick={() => setFilterType(t)}
              className={`px-4 py-2 font-medium transition-colors ${filterType === t ? 'bg-indigo-600 text-white' : 'text-gray-500 hover:bg-gray-50'}`}>
              {t === 'all' ? '전체' : t === 'income' ? '수입' : '지출'}
            </button>
          ))}
        </div>
        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)}
          className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        {(filterMonth || filterType !== 'all' || search) && (
          <button onClick={() => { setFilterType('all'); setFilterMonth(''); setSearch('') }}
            className="px-3 py-2 text-xs text-gray-500 hover:text-indigo-600 border border-gray-200 rounded-xl hover:border-indigo-300 transition-colors">
            초기화
          </button>
        )}
      </div>

      {/* 요약 바 */}
      {filtered.length > 0 && (
        <div className="flex gap-4 text-xs text-gray-500 mb-5 px-1">
          <span>{filtered.length}건</span>
          {totalIncome > 0 && <span className="text-emerald-600 font-medium">+{fmtMoney(totalIncome)}</span>}
          {totalExpense > 0 && <span className="text-red-500 font-medium">-{fmtMoney(totalExpense)}</span>}
        </div>
      )}

      {grouped.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">{search ? '🔍' : '📭'}</p>
          <p>{search ? `"${search}" 검색 결과가 없어요` : '거래 내역이 없어요'}</p>
        </div>
      ) : (
        <div className="space-y-5">
          {grouped.map(([date, items]) => {
            const dayIncome = items.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0)
            const dayExpense = items.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0)
            return (
              <div key={date}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-bold text-gray-500">{format(new Date(date), 'M월 d일 (EEE)', { locale: ko })}</span>
                  <div className="flex gap-3 text-xs">
                    {dayIncome > 0 && <span className="text-emerald-600">+{fmtMoney(dayIncome)}</span>}
                    {dayExpense > 0 && <span className="text-red-500">-{fmtMoney(dayExpense)}</span>}
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-50">
                  {items.map(t => (
                    <div key={t.id} className="flex items-center justify-between px-4 py-3 group">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center text-lg flex-shrink-0">
                          {(t.categories as any)?.icon ?? '💸'}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{t.description || (t.categories as any)?.name || '-'}</p>
                          <p className="text-xs text-gray-400">
                            {(t.categories as any)?.name}
                            {t.memo && <span className="ml-1.5 text-gray-300">· {t.memo}</span>}
                            {t.is_fixed && <span className="ml-1.5 text-indigo-400">고정</span>}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className={`text-sm font-bold ${t.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                          {t.type === 'income' ? '+' : '-'}{fmtMoney(t.amount)}
                        </span>
                        <div className="hidden group-hover:flex gap-1">
                          <button onClick={() => { setEditing(t); setShowModal(true) }} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"><Pencil size={14} /></button>
                          <button onClick={() => handleDelete(t.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"><Trash2 size={14} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {showModal && (
        <TransactionModal categories={categories} initial={editing ?? undefined}
          onClose={() => { setShowModal(false); setEditing(null) }}
          onSave={() => { setShowModal(false); setEditing(null); reload() }} />
      )}
      {showCsv && <CsvImportModal categories={categories} onClose={() => setShowCsv(false)} onSave={() => { setShowCsv(false); reload() }} />}
    </div>
  )
}
