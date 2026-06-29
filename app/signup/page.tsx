'use client'
import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Eye, EyeOff } from 'lucide-react'

export default function SignupPage() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const pwMatch = confirm.length > 0 && password === confirm
  const pwMismatch = confirm.length > 0 && password !== confirm

  async function handleSignup(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!username.trim()) { setError('아이디를 입력해주세요.'); return }
    if (!/^[a-zA-Z0-9_]{3,20}$/.test(username)) { setError('아이디는 3~20자의 영문, 숫자, 언더바(_)만 사용 가능합니다.'); return }
    if (pwMismatch || !pwMatch) { setError('비밀번호가 일치하지 않습니다.'); return }
    if (password.length < 6) { setError('비밀번호는 6자 이상이어야 합니다.'); return }

    setLoading(true)
    const supabase = createClient()

    // 아이디 중복 체크
    const { data: existing } = await supabase.from('profiles').select('id').eq('username', username).maybeSingle()
    if (existing) { setError('이미 사용 중인 아이디입니다.'); setLoading(false); return }

    const fakeEmail = `${username}@budgetapp.com`

    const { data, error: signupError } = await supabase.auth.signUp({ email: fakeEmail, password })

    if (signupError) {
      setError(signupError.message || '회원가입 오류가 발생했습니다.')
      setLoading(false)
      return
    }
    if (!data?.user) {
      setError('회원가입에 실패했습니다. 잠시 후 다시 시도해주세요.')
      setLoading(false)
      return
    }

    const { error: profileError } = await supabase.from('profiles').insert({
      id: data.user.id,
      username,
      email: fakeEmail,
      name: name || null,
    })

    if (profileError) {
      setError('프로필 저장 중 오류가 발생했습니다.')
      setLoading(false)
      return
    }

    if (data.session) {
      router.push('/')
      router.refresh()
      return
    }

    setError('회원가입은 완료됐지만 자동 로그인에 실패했습니다. 로그인 화면으로 이동해주세요.')
    setLoading(false)
  }

  return (
    <div className="min-h-screen flex bg-gray-50">
      <div className="hidden lg:flex flex-col justify-between w-[420px] bg-indigo-600 p-10 text-white flex-shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center text-xl">💰</div>
          <span className="font-bold text-xl">가계부</span>
        </div>
        <div>
          <p className="text-4xl font-bold leading-tight mb-4">스마트한<br />돈 관리의<br />시작</p>
          <p className="text-indigo-200 text-sm leading-relaxed">지출을 한눈에 파악하고,<br />예산을 세우고, 목표를 달성하세요.</p>
        </div>
        <div className="text-indigo-300 text-xs">© 2025 가계부</div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center text-lg">💰</div>
            <span className="font-bold text-lg text-gray-900">가계부</span>
          </div>

          <h2 className="text-2xl font-bold text-gray-900 mb-1">회원가입</h2>
          <p className="text-sm text-gray-400 mb-8">무료로 시작하세요</p>

          <form onSubmit={handleSignup} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">이름 (선택)</label>
              <input type="text" value={name} onChange={e => setName(e.target.value)}
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white"
                placeholder="홍길동" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">아이디</label>
              <input type="text" value={username} onChange={e => setUsername(e.target.value)} required autoFocus
                className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white"
                placeholder="영문, 숫자, _ 3~20자" />
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">비밀번호</label>
              <div className="relative">
                <input type={showPw ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} required
                  className="w-full px-4 py-3 pr-11 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm bg-white"
                  placeholder="6자 이상" />
                <button type="button" onClick={() => setShowPw(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPw ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">비밀번호 확인</label>
              <div className="relative">
                <input type={showConfirm ? 'text' : 'password'} value={confirm} onChange={e => setConfirm(e.target.value)} required
                  className={`w-full px-4 py-3 pr-11 border rounded-xl focus:outline-none focus:ring-2 text-sm bg-white transition-colors ${pwMismatch ? 'border-red-300 focus:ring-red-400' : pwMatch ? 'border-emerald-300 focus:ring-emerald-400' : 'border-gray-200 focus:ring-indigo-500'}`}
                  placeholder="비밀번호 재입력" />
                <button type="button" onClick={() => setShowConfirm(v => !v)} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showConfirm ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {pwMatch && <p className="text-xs text-emerald-600 mt-1.5">✓ 비밀번호가 일치합니다</p>}
              {pwMismatch && <p className="text-xs text-red-500 mt-1.5">✗ 비밀번호가 일치하지 않습니다</p>}
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3">
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            <button type="submit" disabled={loading || pwMismatch || !pwMatch}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors text-sm shadow-sm shadow-indigo-200 mt-2">
              {loading ? '가입 중...' : '회원가입'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 mt-6">
            이미 계정이 있으신가요?{' '}
            <Link href="/login" className="text-indigo-600 font-semibold hover:underline">로그인</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
