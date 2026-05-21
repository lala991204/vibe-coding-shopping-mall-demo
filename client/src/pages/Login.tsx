import { type FormEvent, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import { NavBar } from '@/pages/home/NavBar'
import {
  getMe,
  login,
  saveAuthSession,
  type PublicUser,
} from '@/lib/api'
import { getWelcomeMessage } from '@/lib/welcomeMessage'
import './Login.css'

/**
 * `POST /api/auth/login` (auth.controller.js)
 * → 이메일·비밀번호 검증 후 JWT 발급 → 토큰·유저 정보 저장
 */
async function loginWithServer(
  email: string,
  password: string,
): Promise<PublicUser> {
  const normalizedEmail = email.trim().toLowerCase()
  const res = await login({ email: normalizedEmail, password })
  saveAuthSession(res)
  const { user } = await getMe()
  return user
}

export function Login() {
  const navigate = useNavigate()
  const { user, loading: authLoading, logout } = useAuthSession()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [successUser, setSuccessUser] = useState<PublicUser | null>(null)

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/', { replace: true })
    }
  }, [authLoading, user, navigate])

  useEffect(() => {
    if (!successUser) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [successUser])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setError('이메일과 비밀번호를 입력해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      const user = await loginWithServer(trimmedEmail, password)
      setSuccessUser(user)
    } catch (err) {
      if (err instanceof TypeError) {
        setError('서버에 연결할 수 없습니다. 백엔드가 실행 중인지 확인해 주세요.')
        return
      }
      setError(
        err instanceof Error
          ? err.message
          : '로그인에 실패했습니다.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  function handleSuccessConfirm() {
    setSuccessUser(null)
    navigate('/', { replace: true })
  }

  if (authLoading) {
    return (
      <div className="login-layout">
        <NavBar user={user} authLoading onLogout={logout} showCategories={false} />
        <div className="login-page login-page--checking">
          <p className="login-page__checking">로그인 상태 확인 중…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="login-layout">
      <NavBar user={user} authLoading={false} onLogout={logout} showCategories={false} />
      <div className="login-page">
      <div className="login-card">
        <h1 className="login-card__title">로그인</h1>
        <p className="login-card__subtitle">
          이메일과 비밀번호를 입력하세요.
        </p>

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <input
            id="login-email"
            className="login-input"
            type="email"
            autoComplete="email"
            placeholder="이메일"
            value={email}
            onChange={(ev) => setEmail(ev.target.value)}
            disabled={submitting}
          />

          <div className="login-password-wrap">
            <input
              id="login-password"
              className="login-input login-input--password"
              type="password"
              autoComplete="current-password"
              placeholder="비밀번호"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              disabled={submitting}
            />
            <button
              type="button"
              className="login-forgot"
              onClick={() =>
                setNotice('비밀번호 찾기 기능은 준비 중입니다.')
              }
            >
              비밀번호를 잊었나요?
            </button>
          </div>

          {error && (
            <p className="login-form__error" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="login-btn login-btn--primary"
            disabled={submitting}
          >
            {submitting ? '로그인 중…' : '로그인'}
          </button>
        </form>

        <p className="login-signup-prompt">
          계정이 없으신가요?{' '}
          <Link className="login-signup-link" to="/signup">
            계정생성
          </Link>
        </p>

        {notice && (
          <p className="login-notice" role="status">
            {notice}
          </p>
        )}

        <p className="login-card__footer">
          <Link to="/">메인으로</Link>
        </p>
      </div>

      {successUser && (
        <div className="login-modal-overlay">
          <div
            className="login-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="login-success-title"
          >
            <h2 id="login-success-title" className="login-modal__title">
              로그인되었습니다!
            </h2>
            <p className="login-modal__text">
              {getWelcomeMessage(successUser)}
            </p>
            <button
              type="button"
              className="login-btn login-btn--primary login-modal__btn"
              onClick={handleSuccessConfirm}
            >
              확인
            </button>
          </div>
        </div>
      )}
      </div>
    </div>
  )
}
