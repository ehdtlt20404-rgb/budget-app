'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { FixedExpense, Category } from '@/lib/types'
import { Plus, Trash2, ToggleLeft, ToggleRight } from 'lucide-react'

function fmtMoney(n: number) { return n.toLocaleString('ko-KR') + '원' }

export default function FixedClient({ fixed: initial, categories }: { fixed: FixedExpense[], categories: Category[] }) {
  const [fixed, setFixed] = useState(initial)
  const [type, setType] = useState<'income' | 'expense'>('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [description, setDescription] = useState('')
  const [day, setDay] = useState('1')
  const [loading, setLoading] = useState(false)

  const totalFixed = fixed.filter(f => f.is_active && f.type === 'expense').reduce((s, f) => s + f.amount, 0)

  async function handleAdd() {
    if (!amount || !description) return
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase.from('fixed_expenses')
      .insert({ type, amount: parseInt(amount), category_id: categoryId || null, description, day_of_month: parseInt(day) })
      .select('*, categories(*)').single()
    if (data) setFixed(prev => [...prev, data].sort((a, b) => a.day_of_month - b.day_of_month))
    setAmount(''); setDescription(''); setCategoryId(''); setDay('1'); setLoading(false)
  }

  async function handleToggle(id: string, current: boolean) {
    const supabase = createClient()
    await supabase.from('fixed_expenses').update({ is_active: !current }).eq('id', id)
    setFixed(prev => prev.map(f => f.id === id ? { ...f, is_active: !current } : f))
  }

  async function handleDelete(id: string) {
    if (!confirm('삭제하시겠습니까?')) return
    const supabase = createClient()
    await supabase.from('fixed_expenses').delete().eq('id', id)
    setFixed(prev => prev.filter(f => f.id !== id))
  }

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-2">고정지출·수입</h1>
      <p className="text-sm text-gray-400 mb-6">매달 반복되는 항목을 관리하세요</p>

      {fixed.filter(f => f.is_active && f.type === 'expense').length > 0 && (
        <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100 mb-5 flex items-center justify-between">
          <span className="text-sm text-gray-500">월 고정지출 합계</span>
          <span className="text-lg font-bold text-red-500">{fmtMoney(totalFixed)}</span>
        </div>
      )}

      <div className="space-y-3 mb-6">
        {fixed.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-3xl mb-2">📋</p>
            <p className="text-sm">등록된 고정 항목이 없어요</p>
          </div>
        ) : fixed.map(f => {
          const cat = f.categories as any
          return (
            <div key={f.id} className={`bg-white rounded-2xl p-4 shadow-sm border transition-opacity ${f.is_active ? 'border-gray-100' : 'border-gray-100 opacity-50'}`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="text-xl">{cat?.icon ?? (f.type === 'income' ? '💵' : '💸')}</div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{f.description}</p>
                    <p className="text-xs text-gray-400">매월 {f.day_of_month}일 · {cat?.name ?? '-'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className={`text-sm font-bold ${f.type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
                    {f.type === 'income' ? '+' : '-'}{fmtMoney(f.amount)}
                  </span>
                  <button onClick={() => handleToggle(f.id, f.is_active)} className="text-gray-400 hover:text-indigo-600">
                    {f.is_active ? <ToggleRight size={22} className="text-indigo-600" /> : <ToggleLeft size={22} />}
                  </button>
                  <button onClick={() => handleDelete(f.id)} className="text-gray-300 hover:text-red-500"><Trash2 size={16} /></button>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      {/* 추가 폼 */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
        <h3 className="text-sm font-bold text-gray-700 mb-4 flex items-center gap-2"><Plus size={16} /> 고정 항목 추가</h3>
        <div className="space-y-3">
          <div className="flex rounded-xl overflow-hidden border border-gray-200 text-sm">
            {(['expense', 'income'] as const).map(t => (
              <button key={t} onClick={() => setType(t)}
                className={`flex-1 py-2 font-medium transition-colors ${type === t ? (t === 'income' ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white') : 'text-gray-500'}`}>
                {t === 'income' ? '수입' : '지출'}
              </button>
            ))}
          </div>
          <input value={description} onChange={e => setDescription(e.target.value)} placeholder="항목명 (예: 월세, 넷플릭스)"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <div className="flex gap-2">
            <input type="number" value={amount} onChange={e => setAmount(e.target.value)} placeholder="금액"
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
            <select value={day} onChange={e => setDay(e.target.value)}
              className="w-24 px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
              {Array.from({ length: 31 }, (_, i) => <option key={i + 1} value={i + 1}>{i + 1}일</option>)}
            </select>
          </div>
          <select value={categoryId} onChange={e => setCategoryId(e.target.value)}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="">카테고리 (선택)</option>
            {categories.filter(c => c.type === type).map(c => <option key={c.id} value={c.id}>{c.icon} {c.name}</option>)}
          </select>
          <button onClick={handleAdd} disabled={loading || !amount || !description}
            className="w-full py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium disabled:opacity-50 hover:bg-indigo-700">추가</button>
        </div>
      </div>
    </div>
  )
}
