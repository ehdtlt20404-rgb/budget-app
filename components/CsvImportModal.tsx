'use client'
import { useState, useRef } from 'react'
import { X, Upload, CheckCircle } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Category } from '@/lib/types'

interface ParsedRow { date: string; amount: number; type: 'income' | 'expense'; description: string }

const BANK_PARSERS: Record<string, (rows: string[][]) => ParsedRow[]> = {
  '국민': (rows) => rows.slice(1).map(r => ({
    date: r[0]?.replace(/\./g, '-').slice(0, 10) ?? '',
    description: r[2] ?? '',
    amount: Math.abs(parseInt((r[4] || r[3] || '0').replace(/,/g, ''))),
    type: (r[3] && parseInt(r[3].replace(/,/g, '')) > 0 ? 'expense' : 'income') as 'income' | 'expense',
  })).filter(r => r.date && r.amount > 0),
  '신한': (rows) => rows.slice(1).map(r => ({
    date: r[0]?.slice(0, 10).replace(/\//g, '-') ?? '',
    description: r[2] ?? '',
    amount: Math.abs(parseInt((r[3] || r[4] || '0').replace(/,/g, ''))),
    type: (r[3] && parseInt(r[3].replace(/,/g, '')) > 0 ? 'expense' : 'income') as 'income' | 'expense',
  })).filter(r => r.date && r.amount > 0),
  '카카오': (rows) => rows.slice(1).map(r => ({
    date: r[0]?.slice(0, 10) ?? '',
    description: r[1] ?? '',
    amount: Math.abs(parseInt((r[2] || '0').replace(/,/g, ''))),
    type: (parseInt((r[2] || '0').replace(/,/g, '')) < 0 ? 'expense' : 'income') as 'income' | 'expense',
  })).filter(r => r.date && r.amount > 0),
  '기타': (rows) => rows.slice(1).map(r => ({
    date: r[0]?.slice(0, 10).replace(/\./g, '-').replace(/\//g, '-') ?? '',
    description: r[1] ?? r[2] ?? '',
    amount: Math.abs(parseInt((r[2] || r[3] || '0').replace(/,/g, ''))),
    type: 'expense' as const,
  })).filter(r => r.date && r.amount > 0),
}

function parseCsv(text: string): string[][] {
  return text.split('\n').map(line => line.split(',').map(c => c.trim().replace(/^"|"$/g, '')))
}

export default function CsvImportModal({ categories, onClose, onSave }: { categories: Category[], onClose: () => void, onSave: () => void }) {
  const [bank, setBank] = useState('카카오')
  const [parsed, setParsed] = useState<ParsedRow[]>([])
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const text = ev.target?.result as string
      const rows = parseCsv(text)
      const parser = BANK_PARSERS[bank] ?? BANK_PARSERS['기타']
      setParsed(parser(rows).slice(0, 200))
    }
    reader.readAsText(file, 'utf-8')
  }

  async function handleImport() {
    if (!parsed.length) return
    setLoading(true)
    const supabase = createClient()
    await supabase.from('transactions').insert(
      parsed.map(r => ({ type: r.type, amount: r.amount, description: r.description, date: r.date }))
    )
    setLoading(false)
    setDone(true)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-bold text-gray-900">CSV 가져오기</h2>
          <button onClick={onClose}><X size={20} className="text-gray-400" /></button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {done ? (
            <div className="text-center py-8">
              <CheckCircle size={48} className="text-emerald-500 mx-auto mb-3" />
              <p className="font-bold text-gray-800">{parsed.length}건 가져오기 완료!</p>
              <button onClick={onSave} className="mt-4 px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium">확인</button>
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">은행 선택</label>
                <div className="flex gap-2">
                  {Object.keys(BANK_PARSERS).map(b => (
                    <button key={b} onClick={() => setBank(b)}
                      className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${bank === b ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-200 text-gray-600 hover:bg-gray-50'}`}>
                      {b}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">CSV 파일 선택</label>
                <div onClick={() => fileRef.current?.click()}
                  className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center cursor-pointer hover:border-indigo-400 transition-colors">
                  <Upload size={24} className="text-gray-300 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">클릭해서 파일 선택</p>
                  <p className="text-xs text-gray-400 mt-1">은행 앱에서 거래내역 CSV 다운로드 후 업로드</p>
                  <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} className="hidden" />
                </div>
              </div>

              {parsed.length > 0 && (
                <div>
                  <p className="text-sm font-medium text-gray-700 mb-2">{parsed.length}건 미리보기</p>
                  <div className="max-h-48 overflow-y-auto border border-gray-100 rounded-xl">
                    {parsed.slice(0, 10).map((r, i) => (
                      <div key={i} className="flex items-center justify-between px-3 py-2 border-b border-gray-50 text-xs">
                        <span className="text-gray-500">{r.date}</span>
                        <span className="text-gray-700 flex-1 px-2 truncate">{r.description}</span>
                        <span className={r.type === 'income' ? 'text-emerald-600 font-medium' : 'text-red-500 font-medium'}>
                          {r.type === 'income' ? '+' : '-'}{r.amount.toLocaleString()}원
                        </span>
                      </div>
                    ))}
                    {parsed.length > 10 && <p className="text-center text-xs text-gray-400 py-2">외 {parsed.length - 10}건...</p>}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {!done && (
          <div className="px-6 pb-5 flex gap-3">
            <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600">취소</button>
            <button onClick={handleImport} disabled={loading || !parsed.length}
              className="flex-1 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium disabled:opacity-50">
              {loading ? '가져오는 중...' : `${parsed.length}건 가져오기`}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
