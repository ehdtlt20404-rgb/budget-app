'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Budget, Category, Transaction } from '@/lib/types'
import { Target, Pencil, Trash2, Plus } from 'lucide-react'

function fmtMoney(n: number) { return n.toLocaleString('ko-KR') + '원' }

export default function BudgetClient({ budgets: initial, categories, transactions, yearMonth }: {
  budgets: Budget[], categories: Category[], transactions: Transaction[], yearMonth: string
}) {
  const [budgets, setBudgets] = useState(initial)
  const [editId, setEditId] = useState<string | null>(null)
  const [newCatId, setNewCatId] = useState('')
  const [newAmount, setNewAmount] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [loading, setLoading] = useState(false)

  const spentMap: Record<string, number> = {}
  transactions.forEach(t => { spentMap[t.category_id ?? ''] = (spentMap[t.category_id ?? ''] ?? 0) + t.amount })

  const totalBudget = budgets.reduce((s, b) => s + b.amount, 0)
  const totalSpent = budgets.reduce((s, b) => s + (spentMap[b.category_id] ?? 0), 0)

  const unbudgeted = categories.filter(c => !budgets.find(b => b.category_id === c.id))

  async function handleAdd() {
    if (!newCatId || !newAmount) return
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase.from('budgets').insert({ category_id: newCatId, amount: parseInt(newAmount), year_month: yearMonth }).select('*, categories(*)').single()
    if (data) setBudgets(prev => [...prev, data])
    setNewCatId(''); setNewAmount(''); setLoading(false)
  }

  async function handleUpdate(id: string) {
    if (!editAmount) return
    setLoading(true)
    const supabase = createClient()
    await supabase.from('budgets').update({ amount: parseInt(editAmount) }).eq('id', id)
    setBudgets(prev => prev.map(b => b.id === id ? { ...b, amount: parseInt(editAmount) } : b))
    setEditId(null); setEditAmount(''); setLoading(false)
  }

  async function handleDelete(id: string) {
    if (!confirm('예산을 삭제하시겠습니까?')) return
    const supabase = createClient()
    await supabase.from('budgets').delete().eq('id', id)
    setBudgets(prev => prev.filter(b => b.id !== id))
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">예산 관리</h1>
      <p className="text-sm text-gray-400 mb-6">{yearMonth.replace('-', '년 ')}월 예산 설정</p>

      {/* 총 예산 현황 */}
      {budgets.length > 0 && (
        <div className="bg-indigo-600 text-white rounded-2xl p-5 mb-6">
          <div className="flex justify-between items-start mb-3">
            <div>
              <p className="text-indigo-200 text-sm">이번 달 총 예산</p>
              <p className="text-2xl font-bold mt-0.5">{fmtMoney(totalBudget)}</p>
            </div>
            <div className="text-right">
              <p className="text-indigo-200 text-sm">사용</p>
              <p className="text-2xl font-bold mt-0.5">{fmtMoney(totalSpent)}</p>
            </div>
          </div>
          <div className="h-2 bg-indigo-500 rounded-full overflow-hidden">
            <div className="h-full bg-white rounded-full transition-all" style={{ width: `${Math.min(100, (totalSpent / totalBudget) * 100)}%` }} />
          </div>
          <p className="text-right text-indigo-200 text-xs mt-1">{Math.round((totalSpent / totalBudget) * 100)}% 사용</p>
        </div>
      )}

      {/* 예산 목록 */}
      <div className="space-y-3 mb-6">
        {budgets.map(b => {
          const cat = b.categories as any
          const spent = spentMap[b.category_id] ?? 0
          const pct = Math.min(100, Math.round((spent / b.amount) * 100))
          const over = spent > b.amount
          return (
            <div key={b.id} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-800">{cat?.icon} {cat?.name}</span>
                <div className="flex items-center gap-2">
                  {editId === b.id ? (
                    <>
                      <input type="number" value={editAmount} onChange={e => setEditAmount(e.target.value)} autoFocus
                        className="w-28 px-2 py-1 border border-gray-200 rounded-lg text-sm" />
                      <button onClick={() => handleUpdate(b.id)} className="text-xs text-white bg-indigo-600 px-2 py-1 rounded-lg">저장</button>
                      <button onClick={() => setEditId(null)} className="text-xs text-gray-400">취소</button>
                    </>
                  ) : (
                    <>
                      <span className={`text-sm font-semibold ${over ? 'text-red-500' : 'text-gray-700'}`}>{fmtMoney(spent)} / {fmtMoney(b.amount)}</span>
                      <button onClick={() => { setEditId(b.id); setEditAmount(String(b.amount)) }} className="p-1 text-gray-400 hover:text-indigo-600"><Pencil size={14} /></button>
                      <button onClick={() => handleDelete(b.id)} className="p-1 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
                    </>
                  )}
                </div>
              </div>
              <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: over ? '#ef4444' : cat?.color ?? '#6366f1' }} />
              </div>
              {over && <p className="text-xs text-red-500 mt-1">⚠️ 예산 초과 {fmtMoney(spent - b.amount)}</p>}
            </div>
          )
        })}
      </div>

      {/* 새 예산 추가 */}
      {unbudgeted.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <h3 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2"><Plus size={16} /> 예산 추가</h3>
          <div className="flex gap-2">
            <select value={newCatId} onChange={e => setNewCatId(e.target.value)}
              className="flex-1 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              <option value="">카테고리 선택</option>
              {unbudgeted.map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
            </select>
            <input type="number" value={newAmount} onChange={e => setNewAmount(e.target.value)} placeholder="금액"
              className="w-32 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <button onClick={handleAdd} disabled={loading || !newCatId || !newAmount}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-indigo-700">추가</button>
          </div>
        </div>
      )}
    </div>
  )
}
