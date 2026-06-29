'use client'
import { useState, useEffect } from 'react'
import { X, Delete } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Category, Transaction } from '@/lib/types'
import { format, subDays } from 'date-fns'

interface Props {
  categories: Category[]
  onClose: () => void
  onSave: () => void
  initial?: Partial<Transaction>
}

const CALC_BTNS = ['7','8','9','4','5','6','1','2','3','00','0','⌫']

export default function TransactionModal({ categories, onClose, onSave, initial }: Props) {
  const [type, setType] = useState<'income' | 'expense'>(initial?.type ?? 'expense')
  const [display, setDisplay] = useState(initial?.amount ? String(initial.amount) : '')
  const [categoryId, setCategoryId] = useState(initial?.category_id ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [memo, setMemo] = useState(initial?.memo ?? '')
  const [date, setDate] = useState(initial?.date ?? format(new Date(), 'yyyy-MM-dd'))
  const [isFixed, setIsFixed] = useState(initial?.is_fixed ?? false)
  const [loading, setLoading] = useState(false)
  const [visible, setVisible] = useState(false)

  useEffect(() => { setTimeout(() => setVisible(true), 10) }, [])

  function handleClose() {
    setVisible(false)
    setTimeout(onClose, 300)
  }

  function handleCalc(btn: string) {
    if (btn === '⌫') {
      setDisplay(prev => prev.slice(0, -1))
    } else {
      setDisplay(prev => {
        const next = prev + btn
        return next.length > 10 ? prev : next
      })
    }
  }

  const amount = parseInt(display || '0')
  const displayFormatted = amount > 0 ? amount.toLocaleString('ko-KR') : '0'

  const filtered = categories.filter(c => c.type === type)

  const today = format(new Date(), 'yyyy-MM-dd')
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')
  const dayBefore = format(subDays(new Date(), 2), 'yyyy-MM-dd')

  async function handleSave() {
    if (!amount) return
    setLoading(true)
    const supabase = createClient()
    const payload = {
      type, amount,
      category_id: categoryId || null,
      description: description || null,
      memo: memo || null,
      date, is_fixed: isFixed,
    }
    if (initial?.id) {
      await supabase.from('transactions').update(payload).eq('id', initial.id)
    } else {
      await supabase.from('transactions').insert(payload)
    }
    setLoading(false)
    onSave()
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* 배경 딤 */}
      <div
        className={`absolute inset-0 bg-black/40 transition-opacity duration-300 ${visible ? 'opacity-100' : 'opacity-0'}`}
        onClick={handleClose}
      />

      {/* 슬라이드 패널 */}
      <div className={`relative bg-white w-full max-w-sm h-full flex flex-col shadow-2xl transition-transform duration-300 ${visible ? 'translate-x-0' : 'translate-x-full'}`}>

        {/* 헤더 */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 flex-shrink-0">
          <h2 className="font-bold text-gray-900 text-base">{initial?.id ? '내역 수정' : '내역 추가'}</h2>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 p-1"><X size={20} /></button>
        </div>

        {/* 수입/지출 토글 */}
        <div className="flex px-5 pt-4 gap-2 flex-shrink-0">
          {(['expense', 'income'] as const).map(t => (
            <button key={t} onClick={() => { setType(t); setCategoryId('') }}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${type === t
                ? t === 'income' ? 'bg-emerald-500 text-white shadow-sm' : 'bg-red-500 text-white shadow-sm'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
              {t === 'income' ? '수입' : '지출'}
            </button>
          ))}
        </div>

        {/* 금액 표시 */}
        <div className={`mx-5 mt-4 rounded-2xl p-4 flex-shrink-0 ${type === 'income' ? 'bg-emerald-50' : 'bg-red-50'}`}>
          <p className="text-xs font-medium text-gray-400 mb-1">금액</p>
          <p className={`text-3xl font-bold ${type === 'income' ? 'text-emerald-600' : 'text-red-500'}`}>
            {displayFormatted}<span className="text-lg ml-1">원</span>
          </p>
        </div>

        {/* 계산기 */}
        <div className="px-5 pt-3 grid grid-cols-3 gap-2 flex-shrink-0">
          {CALC_BTNS.map(btn => (
            <button key={btn} onClick={() => handleCalc(btn)}
              className={`py-3 rounded-xl text-base font-semibold transition-all active:scale-95 ${
                btn === '⌫'
                  ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  : 'bg-gray-50 text-gray-800 hover:bg-gray-100'
              }`}>
              {btn === '⌫' ? <Delete size={18} className="mx-auto" /> : btn}
            </button>
          ))}
        </div>

        {/* 스크롤 영역 */}
        <div className="flex-1 overflow-y-auto px-5 pt-4 space-y-4 pb-4">
          {/* 날짜 빠른 선택 */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1.5">날짜</p>
            <div className="flex gap-2 mb-2">
              {[{ label: '그제', val: dayBefore }, { label: '어제', val: yesterday }, { label: '오늘', val: today }].map(({ label, val }) => (
                <button key={val} onClick={() => setDate(val)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${date === val ? 'bg-indigo-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
                  {label}
                </button>
              ))}
              <input type="date" value={date} onChange={e => setDate(e.target.value)}
                className="flex-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500" />
            </div>
          </div>

          {/* 카테고리 */}
          <div>
            <p className="text-xs font-semibold text-gray-500 mb-1.5">카테고리</p>
            <div className="grid grid-cols-4 gap-1.5">
              {filtered.map(c => (
                <button key={c.id} onClick={() => setCategoryId(c.id)}
                  className={`flex flex-col items-center gap-1 p-2 rounded-xl border text-xs transition-all ${categoryId === c.id ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-100 bg-gray-50 text-gray-600 hover:bg-gray-100'}`}>
                  <span className="text-xl">{c.icon}</span>
                  <span className="truncate w-full text-center text-xs">{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 내용 */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">내용</label>
            <input type="text" value={description} onChange={e => setDescription(e.target.value)} placeholder="거래 내용"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white" />
          </div>

          {/* 메모 */}
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1.5">메모 (선택)</label>
            <input type="text" value={memo} onChange={e => setMemo(e.target.value)} placeholder="메모"
              className="w-full px-3 py-2.5 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white" />
          </div>

          {/* 고정지출 */}
          <label className="flex items-center gap-2.5 cursor-pointer">
            <div onClick={() => setIsFixed(v => !v)}
              className={`w-10 h-6 rounded-full transition-colors flex items-center px-0.5 ${isFixed ? 'bg-indigo-600' : 'bg-gray-300'}`}>
              <div className={`w-5 h-5 bg-white rounded-full shadow transition-transform ${isFixed ? 'translate-x-4' : 'translate-x-0'}`} />
            </div>
            <span className="text-sm text-gray-600">고정 지출/수입으로 등록</span>
          </label>
        </div>

        {/* 저장 버튼 */}
        <div className="px-5 pb-6 pt-2 border-t border-gray-100 flex-shrink-0">
          <button onClick={handleSave} disabled={loading || !amount}
            className={`w-full py-3.5 rounded-2xl text-sm font-bold disabled:opacity-40 transition-all ${type === 'income' ? 'bg-emerald-500 hover:bg-emerald-600 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'} shadow-sm`}>
            {loading ? '저장 중...' : `${displayFormatted}원 저장`}
          </button>
        </div>
      </div>
    </div>
  )
}
