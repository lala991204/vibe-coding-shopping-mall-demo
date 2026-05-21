import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthSession } from '@/hooks/useAuthSession'
import { NavBar } from '@/pages/home/NavBar'
import {
  createUser,
  listUsers,
  type CreateUserPayload,
  type PublicUser,
} from '@/lib/api'
import './Signup.css'

const PASSWORD_RE =
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[^A-Za-z\d\s]).{8,20}$/

/** 셀렉트에서 고를 수 있는 메일 도메인 (오타 방지) */
const EMAIL_DOMAIN_PRESETS = [
  { value: 'gmail.com', label: 'gmail.com' },
  { value: 'naver.com', label: 'naver.com' },
  { value: 'daum.net', label: 'daum.net' },
  { value: 'hanmail.net', label: 'hanmail.net' },
] as const

const EMAIL_DOMAIN_CUSTOM = '__custom__'

function resolveEmailDomain(select: string, custom: string): string {
  if (select === EMAIL_DOMAIN_CUSTOM) return custom.trim()
  return select.trim()
}

function isEmailPartsOk(local: string, domain: string): boolean {
  const l = local.trim()
  const d = domain.trim()
  if (!l || !d) return false
  if (l.includes('@') || l.includes(' ') || d.includes('@')) return false
  return true
}

/**
 * `POST /api/users` → `users.controller.js` 의 `createUser` → MongoDB `User` 저장
 */
async function saveUserToDatabase(
  payload: CreateUserPayload,
): Promise<PublicUser> {
  return createUser(payload)
}

export function Signup() {
  const navigate = useNavigate()
  const { user, loading: authLoading, logout } = useAuthSession()
  const [emailLocal, setEmailLocal] = useState('')
  const [emailDomainSelect, setEmailDomainSelect] = useState('')
  const [emailDomainCustom, setEmailDomainCustom] = useState('')
  const [password, setPassword] = useState('')
  const [passwordConfirm, setPasswordConfirm] = useState('')
  const [name, setName] = useState('')

  const [emailDupStatus, setEmailDupStatus] = useState<
    'idle' | 'ok' | 'fail'
  >('idle')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [dupHint, setDupHint] = useState<string | null>(null)
  const [congratsOpen, setCongratsOpen] = useState(false)

  const [agreeTerms, setAgreeTerms] = useState(false)
  const [agreePrivacy, setAgreePrivacy] = useState(false)
  const [agreeMarketing, setAgreeMarketing] = useState(false)
  const allCheckboxRef = useRef<HTMLInputElement>(null)

  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const emailDomainResolved = resolveEmailDomain(
    emailDomainSelect,
    emailDomainCustom,
  )
  const emailFull = `${emailLocal.trim().toLowerCase()}@${emailDomainResolved.toLowerCase()}`

  const dupError =
    emailDupStatus === 'fail' ? '이미 사용 중인 이메일입니다' : null

  const passwordError =
    touched.password && password.length === 0
      ? '비밀번호를 입력해 주세요.'
      : touched.password &&
          password.length > 0 &&
          !PASSWORD_RE.test(password)
        ? '20자 이내의 비밀번호를 입력해주세요 (문자·숫자·특수문자 포함 8~20자)'
        : null

  const passwordConfirmError =
    touched.passwordConfirm &&
    passwordConfirm.length > 0 &&
    password !== passwordConfirm
      ? '비밀번호가 일치하지 않습니다'
      : null

  const nameError =
    touched.name && name.trim().length === 0 ? '이름을 입력해 주세요' : null

  const emailError =
    touched.email &&
    !isEmailPartsOk(emailLocal, emailDomainResolved)
      ? '이메일 아이디와 도메인을 모두 올바르게 입력해 주세요'
      : null

  const allAgreementsChecked = agreeTerms && agreePrivacy && agreeMarketing
  const someAgreementChecked = agreeTerms || agreePrivacy || agreeMarketing

  useEffect(() => {
    const el = allCheckboxRef.current
    if (!el) return
    el.indeterminate =
      someAgreementChecked && !allAgreementsChecked
  }, [someAgreementChecked, allAgreementsChecked])

  useEffect(() => {
    if (!authLoading && user) {
      navigate('/', { replace: true })
    }
  }, [authLoading, user, navigate])

  useEffect(() => {
    if (!congratsOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [congratsOpen])

  const agreementError =
    touched.agreements && (!agreeTerms || !agreePrivacy)
      ? '필수 약관에 모두 동의해 주세요.'
      : null

  function setAllAgreements(checked: boolean) {
    setAgreeTerms(checked)
    setAgreePrivacy(checked)
    setAgreeMarketing(checked)
  }

  async function handleDuplicateCheck() {
    setTouched((t) => ({ ...t, email: true }))
    setSubmitError(null)
    setDupHint(null)

    if (!isEmailPartsOk(emailLocal, emailDomainResolved)) {
      setDupHint('이메일 아이디와 도메인을 모두 선택·입력해 주세요.')
      setEmailDupStatus('idle')
      return
    }

    try {
      const users = await listUsers()
      const taken = users.some(
        (u) => u.email.toLowerCase() === emailFull.toLowerCase(),
      )
      setEmailDupStatus(taken ? 'fail' : 'ok')
    } catch {
      setEmailDupStatus('idle')
      setDupHint('중복 확인 중 오류가 났습니다. 서버 연결을 확인해 주세요.')
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setSubmitError(null)
    setTouched({
      password: true,
      passwordConfirm: true,
      name: true,
      email: true,
      agreements: true,
    })

    if (!isEmailPartsOk(emailLocal, emailDomainResolved)) return
    if (!PASSWORD_RE.test(password)) return
    if (password !== passwordConfirm) return
    if (!name.trim()) return
    if (!agreeTerms || !agreePrivacy) return

    if (emailDupStatus !== 'ok') {
      setSubmitError('이메일 중복 확인을 완료해 주세요.')
      return
    }

    setSubmitting(true)
    try {
      await saveUserToDatabase({
        email: emailFull,
        name: name.trim(),
        password,
        marketingOptIn: agreeMarketing,
      })
      setCongratsOpen(true)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '가입에 실패했습니다.'
      if (
        /already registered|Email already|이미/i.test(msg) ||
        msg.includes('409')
      ) {
        setEmailDupStatus('fail')
      }
      setSubmitError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  function handleCongratsConfirm() {
    setCongratsOpen(false)
    navigate('/', { replace: true })
  }

  if (authLoading) {
    return (
      <div className="signup-layout">
        <NavBar user={user} authLoading onLogout={logout} showCategories={false} />
        <div className="signup-page signup-page--checking">
          <p className="signup-page__checking">로그인 상태 확인 중…</p>
        </div>
      </div>
    )
  }

  return (
    <div className="signup-layout">
      <NavBar user={user} authLoading={false} onLogout={logout} showCategories={false} />
      <div className="signup-page">
      <div className="signup-card">
        <h1 className="signup-card__title">회원가입</h1>
        <p className="signup-card__subtitle">
          회원이 되어 다양한 혜택을 경험해 보세요!
        </p>

        <form className="signup-form" onSubmit={handleSubmit} noValidate>
          <div className="signup-field">
            <label className="signup-field__label" htmlFor="name">
              이름
            </label>
            {nameError && (
              <p className="signup-field__error">{nameError}</p>
            )}
            <input
              id="name"
              className="signup-input"
              type="text"
              autoComplete="name"
              placeholder="이름을 입력해주세요"
              value={name}
              onChange={(ev) => setName(ev.target.value)}
              onBlur={() => setTouched((t) => ({ ...t, name: true }))}
            />
          </div>

          <div className="signup-field">
            <span className="signup-field__label">이메일 주소</span>
            {(dupHint || dupError || emailError) && (
              <p className="signup-field__error">
                {dupHint ?? dupError ?? emailError}
              </p>
            )}
            {emailDupStatus === 'ok' &&
              !dupHint &&
              !dupError &&
              !emailError && (
                <p className="signup-field__hint">
                  사용 가능한 이메일입니다.
                </p>
              )}
            <div className="signup-field__row signup-field__row--email">
              <div className="signup-email-row">
                <input
                  id="emailLocal"
                  className="signup-input"
                  type="text"
                  inputMode="email"
                  autoComplete="email"
                  placeholder="example"
                  aria-label="이메일 아이디"
                  value={emailLocal}
                  onChange={(ev) => {
                    setEmailLocal(ev.target.value)
                    setEmailDupStatus('idle')
                    setDupHint(null)
                  }}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                />
                <span className="signup-email-at" aria-hidden>
                  @
                </span>
                <div className="signup-email-domain-wrap">
                  <select
                    id="emailDomain"
                    className="signup-input signup-input--domain-select"
                    value={emailDomainSelect}
                    aria-label="이메일 도메인 선택"
                    onChange={(ev) => {
                      setEmailDomainSelect(ev.target.value)
                      setEmailDupStatus('idle')
                      setDupHint(null)
                    }}
                    onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  >
                    <option value="">도메인 선택</option>
                    {EMAIL_DOMAIN_PRESETS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                    <option value={EMAIL_DOMAIN_CUSTOM}>직접 입력</option>
                  </select>
                  {emailDomainSelect === EMAIL_DOMAIN_CUSTOM && (
                    <input
                      className="signup-input signup-input--domain-custom"
                      type="text"
                      autoComplete="off"
                      placeholder="예: company.co.kr"
                      aria-label="직접 입력 도메인"
                      value={emailDomainCustom}
                      onChange={(ev) => {
                        setEmailDomainCustom(ev.target.value)
                        setEmailDupStatus('idle')
                        setDupHint(null)
                      }}
                      onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                    />
                  )}
                </div>
              </div>
              <button
                type="button"
                className="signup-btn signup-btn--duplicate"
                onClick={handleDuplicateCheck}
              >
                중복 확인
              </button>
            </div>
          </div>

          <div className="signup-field">
            <label className="signup-field__label" htmlFor="password">
              비밀번호
            </label>
            {passwordError && (
              <p className="signup-field__error">{passwordError}</p>
            )}
            <input
              id="password"
              className="signup-input"
              type="password"
              autoComplete="new-password"
              placeholder="비밀번호 입력 (문자, 숫자, 특수문자 포함 8~20자)"
              value={password}
              onChange={(ev) => setPassword(ev.target.value)}
              onBlur={() =>
                setTouched((t) => ({ ...t, password: true }))
              }
            />
          </div>

          <div className="signup-field">
            <label className="signup-field__label" htmlFor="passwordConfirm">
              비밀번호 확인
            </label>
            {passwordConfirmError && (
              <p className="signup-field__error">{passwordConfirmError}</p>
            )}
            <input
              id="passwordConfirm"
              className="signup-input"
              type="password"
              autoComplete="new-password"
              placeholder="비밀번호 재입력"
              value={passwordConfirm}
              onChange={(ev) => setPasswordConfirm(ev.target.value)}
              onBlur={() =>
                setTouched((t) => ({ ...t, passwordConfirm: true }))
              }
            />
          </div>

          <fieldset className="signup-agreements">
            <p className="signup-agreements__title" id="agreements-heading">
              약관 동의
            </p>
            <ul
              className="signup-agreements__list"
              aria-labelledby="agreements-heading"
            >
              <li>
                <label className="signup-agreements__row signup-agreements__row--all">
                  <input
                    ref={allCheckboxRef}
                    type="checkbox"
                    checked={allAgreementsChecked}
                    onChange={(ev) => setAllAgreements(ev.target.checked)}
                  />
                  <span className="signup-agreements__text">전체 동의</span>
                </label>
              </li>
              <li>
                <label className="signup-agreements__row">
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(ev) => setAgreeTerms(ev.target.checked)}
                  />
                  <span className="signup-agreements__text">
                    <span className="signup-agreements__badge signup-agreements__badge--req">
                      필수
                    </span>{' '}
                    이용약관 동의
                    <span className="signup-agreements__sub">
                      서비스 이용을 위해 필요합니다.
                    </span>
                  </span>
                </label>
              </li>
              <li>
                <label className="signup-agreements__row">
                  <input
                    type="checkbox"
                    checked={agreePrivacy}
                    onChange={(ev) => setAgreePrivacy(ev.target.checked)}
                  />
                  <span className="signup-agreements__text">
                    <span className="signup-agreements__badge signup-agreements__badge--req">
                      필수
                    </span>{' '}
                    개인정보 수집·이용 동의
                    <span className="signup-agreements__sub">
                      회원 식별 및 서비스 제공 목적입니다.
                    </span>
                  </span>
                </label>
              </li>
              <li>
                <label className="signup-agreements__row">
                  <input
                    type="checkbox"
                    checked={agreeMarketing}
                    onChange={(ev) => setAgreeMarketing(ev.target.checked)}
                  />
                  <span className="signup-agreements__text">
                    <span className="signup-agreements__badge signup-agreements__badge--opt">
                      선택
                    </span>{' '}
                    마케팅 정보 수신 동의
                    <span className="signup-agreements__sub">
                      이벤트·혜택 알림 등 (거부해도 가입은 가능합니다)
                    </span>
                  </span>
                </label>
              </li>
            </ul>
            {agreementError && (
              <p className="signup-agreements__error">{agreementError}</p>
            )}
          </fieldset>

          {submitError && (
            <p className="signup-form__submit-error" role="alert">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            className="signup-btn signup-btn--primary"
            disabled={submitting}
          >
            {submitting ? '처리 중…' : '회원가입'}
          </button>
        </form>

        <p className="signup-card__footer">
          이미 계정이 있으신가요? <Link to="/login">로그인</Link>
          <span className="signup-card__footer-sep"> · </span>
          <Link to="/">메인으로</Link>
        </p>
      </div>

      {congratsOpen && (
        <div className="signup-modal-overlay">
          <div
            className="signup-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="signup-congrats-title"
          >
            <h2 id="signup-congrats-title" className="signup-modal__title">
              회원 가입을 축하드립니다!
            </h2>
            <p className="signup-modal__text">
              가입이 완료되었습니다. 메인에서 계속 이용해 주세요.
            </p>
            <button
              type="button"
              className="signup-btn signup-btn--primary signup-modal__btn"
              onClick={handleCongratsConfirm}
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
