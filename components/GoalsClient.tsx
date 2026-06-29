'use client'
import { useState } from 'react'
import { Plus, Trash2, Pencil, PiggyBank } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { SavingsGoal } from '@/lib/types'
import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

function fmtMoney(n: number) { return n.toLocaleString('ko-KR') }

const EMOJIS = ['🎯','🏠','✈️','🚗','💻','📱','💍','🎓','💰','🏋️','🛍️','🎮']

interface GoalFormData {
  title: string
  target_amount: string
  current_amount: string
  emoji: string
  deadline: string
}

const EMPTY: GoalFormData = { title: '', target_amount: '', current_amount: '0', emoji: '🎯', deadline: '' }

export default function GoalsClient({ goals: initial }: { goals: SavingsGoal[] }) {
  const [goals, setGoals] = useState(initial)
  const [showForm, setShowForm] = useState(false)
  const [editing, setEditing] = useState<SavingsGoal | null>(null)
  const [form, setForm] = useState<GoalFormData>(EMPTY)
  const [loading, setLoading] = useState(false)

  async function reload() {
    const supabase = createClient()
    const { data } = await supabase.from('savings_goals').select('*').order('created_at', { ascending: false })
    setGoals(data ?? [])
  }

  function openNew() { setForm(EMPTY); setEditing(null); setShowForm(true) }
  function openEdit(g: SavingsGoal) {
    setForm({ title: g.title, target_amount: String(g.target_amount), current_amount: String(g.current_amount), emoji: g.emoji, deadline: g.deadline ?? '' })
    setEditing(g)
    setShowForm(true)
  }

  async function handleSave() {
    if (!form.title || !form.target_amount) return
    setLoading(true)
    const supabase = createClient()
    const payload = {
      title: form.title,
      target_amount: parseInt(form.target_amount.replace(/,/g, '')),
      current_amount: parseInt(form.current_amount.replace(/,/g, '') || '0'),
      emoji: form.emoji,
      deadline: form.deadline || null,
    }
    if (editing) {
      await supabase.from('savings_goals').update(payload).eq('id', editing.id)
    } else {
      await supabase.from('savings_goals').insert(payload)
    }
    setLoading(false)
    setShowForm(false)
    setEditing(null)
    reload()
  }

  async function handleAddAmount(g: SavingsGoal, add: number) {
    const supabase = createClient()
    const next = Math.min(g.target_amount, g.current_amount + add)
    await supabase.from('savings_goals').update({ current_amount: next }).eq('id', g.id)
    reload()
  }

  async function handleDelete(id: string) {
    if (!confirm('삭제하시겠습니까?')) return
    const supabase = createClient()
    await supabase.from('savings_goals').delete().eq('id', id)
    setGoals(prev => prev.filter(g => g.id !== id))
  }

  return (
    <div className="p-6 max-w-3xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">목표 저축</h1>
          <p className="text-sm text-gray-400 mt-0.5">목표를 세우고 차근차근 모아보세요</p>
        </div>
        <button onClick={openNew}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm">
          <Plus size={16} /> 목표 추가
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="text-center py-20">
          <PiggyBank size={48} className="mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-gray-400 font-medium">목표가 없어요</p>
          <p className="text-gray-300 dark:text-gray-600 text-sm mt-1">첫 번째 저축 목표를 만들어보세요!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {goals.map(g => {
            const pct = Math.min(100, Math.round((g.current_amount / g.target_amount) * 100))
            const done = g.current_amount >= g.target_amount
            const remain = g.target_amount - g.current_amount
            return (
              <div key={g.id} className={`bg-white dark:bg-gray-900 rounded-2xl p-5 shadow-sm border transition-all ${done ? 'border-emerald-200 dark:border-emerald-800' : 'border-gray-100 dark:border-gray-800'}`}>
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{g.emoji}</span>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-gray-900 dark:text-white">{g.title}</h3>
                        {done && <span className="text-xs bg-emerald-100 dark:bg-emerald-900 text-emerald-600 dark:text-emerald-400 px-2 py-0.5 rounded-full font-semibold">달성!</span>}
                      </div>
                      {g.deadline && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          목표일: {format(new Date(g.deadline), 'yyyy년 M월 d일', { locale: ko })}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(g)} className="p-1.5 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950"><Pencil size={14} /></button>
                    <button onClick={() => handleDelete(g.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950"><Trash2 size={14} /></button>
                  </div>
                </div>

                {/* 진행률 바 */}
                <div className="mb-3">
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-bold text-gray-800 dark:text-gray-200">{fmtMoney(g.current_amount)}원</span>
                    <span className="text-gray-400">{fmtMoney(g.target_amount)}원</span>
                  </div>
                  <div className="h-3 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                    <div className={`h-full rounded-full transition-all duration-500 ${done ? 'bg-emerald-500' : 'bg-indigo-500'}`} style={{ width: `${pct}%` }} />
                  </div>
                  <div className="flex justify-between mt-1">
                    <span className={`text-xs font-semibold ${done ? 'text-emerald-600' : 'text-indigo-600'}`}>{pct}%</span>
                    {!done && <span className="text-xs text-gray-400">남은 금액 {fmtMoney(remain)}원</span>}
                  </div>
                </div>

                {/* 금액 추가 버튼 */}
                {!done && (
                  <div className="flex gap-2 mt-3">
                    {[10000, 50000, 100000].map(amt => (
                      <button key={amt} onClick={() => handleAddAmount(g, amt)}
                        className="flex-1 py-1.5 text-xs font-semibold bg-gray-50 dark:bg-gray-800 text-gray-600 dark:text-gray-400 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-950 hover:text-indigo-600 transition-colors border border-gray-100 dark:border-gray-700">
                        +{fmtMoney(amt)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* 폼 모달 */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4">
          <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="font-bold text-gray-900 dark:text-white mb-5">{editing ? '목표 수정' : '새 목표 추가'}</h3>

            {/* 이모지 선택 */}
            <div className="mb-4">
              <p className="text-xs font-semibold text-gray-500 mb-2">아이콘</p>
              <div className="flex flex-wrap gap-2">
                {EMOJIS.map(e => (
                  <button key={e} onClick={() => setForm(f => ({ ...f, emoji: e }))}
                    className={`w-9 h-9 rounded-xl text-xl flex items-center justify-center transition-all ${form.emoji === e ? 'bg-indigo-100 dark:bg-indigo-900 ring-2 ring-indigo-500' : 'bg-gray-50 dark:bg-gray-800 hover:bg-gray-100 dark:hover:bg-gray-700'}`}>
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">목표 이름</label>
                <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="예: 제주도 여행"
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">목표 금액 (원)</label>
                <input type="number" value={form.target_amount} onChange={e => setForm(f => ({ ...f, target_amount: e.target.value }))} placeholder="0"
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">현재 모은 금액 (원)</label>
                <input type="number" value={form.current_amount} onChange={e => setForm(f => ({ ...f, current_amount: e.target.value }))} placeholder="0"
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1.5">목표 날짜 (선택)</label>
                <input type="date" value={form.deadline} onChange={e => setForm(f => ({ ...f, deadline: e.target.value }))}
                  className="w-full px-3 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
              </div>
            </div>

            <div className="flex gap-3 mt-5">
              <button onClick={() => { setShowForm(false); setEditing(null) }}
                className="flex-1 py-2.5 border border-gray-200 dark:border-gray-700 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800">취소</button>
              <button onClick={handleSave} disabled={loading || !form.title || !form.target_amount}
                className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-40 transition-colors">
                {loading ? '저장 중...' : '저장'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
