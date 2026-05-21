import { useEffect, useState } from 'react'
import { BRAND_TAGLINE } from '@/components/BrandLogo'
import './AdminAtmosphere.css'

const STORAGE_KEY = 'lumijeong-admin-settings'

type AdminSettingsState = {
  lowStockAlert: boolean
  newOrderNotify: boolean
  weeklyDigest: boolean
  shopMemo: string
}

const DEFAULT_SETTINGS: AdminSettingsState = {
  lowStockAlert: true,
  newOrderNotify: true,
  weeklyDigest: false,
  shopMemo: '',
}

function loadSettings(): AdminSettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { ...DEFAULT_SETTINGS }
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

function saveSettings(state: AdminSettingsState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

type ToggleFieldProps = {
  label: string
  description: string
  checked: boolean
  onChange: (next: boolean) => void
}

function ToggleField({ label, description, checked, onChange }: ToggleFieldProps) {
  return (
    <div className="admin-atmosphere__field">
      <div className="admin-atmosphere__field-text">
        <strong>{label}</strong>
        <span>{description}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={[
          'admin-atmosphere__toggle',
          checked ? 'admin-atmosphere__toggle--on' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        onClick={() => onChange(!checked)}
      />
    </div>
  )
}

export function AdminSettings() {
  const [settings, setSettings] = useState<AdminSettingsState>(() => loadSettings())
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setSettings(loadSettings())
  }, [])

  function update<K extends keyof AdminSettingsState>(
    key: K,
    value: AdminSettingsState[K],
  ) {
    setSaved(false)
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  function handleSave() {
    saveSettings(settings)
    setSaved(true)
    window.setTimeout(() => setSaved(false), 2800)
  }

  return (
    <div className="admin-atmosphere">
      <header className="admin-page-header">
        <h2 className="admin-page-header__title">설정</h2>
        <p className="admin-page-header__subtitle">
          쇼핑몰의 분위기와 알림을, 조용히 맞춰 두는 곳
        </p>
      </header>

      <section className="admin-atmosphere__hero" aria-label="브랜드 소개">
        <p className="admin-atmosphere__hero-eyebrow">LUMIJEONG</p>
        <h3 className="admin-atmosphere__hero-title">언제나 당신의 빛이 되어 드리겠습니다</h3>
        <p className="admin-atmosphere__hero-copy">
          {BRAND_TAGLINE} — 관리자 화면에서도 그 문장을 잊지 않도록, 매장의
          온도와 알림을 여기서 가볍게 조율할 수 있습니다.
        </p>
      </section>

      <section className="admin-atmosphere__settings-section">
        <header className="admin-atmosphere__settings-head">
          <h3>알림</h3>
          <p>중요한 순간만, 부드럽게 알려 드립니다</p>
        </header>
        <ToggleField
          label="재고 부족 알림"
          description="재고가 5개 이하로 줄면 대시보드에서 확인하세요."
          checked={settings.lowStockAlert}
          onChange={(v) => update('lowStockAlert', v)}
        />
        <ToggleField
          label="신규 주문 알림"
          description="새 주문이 들어오면 주문 관리 메뉴를 확인합니다."
          checked={settings.newOrderNotify}
          onChange={(v) => update('newOrderNotify', v)}
        />
        <ToggleField
          label="주간 요약"
          description="한 주의 빛 — 매출·주문 요약을 이메일로 (준비 중)."
          checked={settings.weeklyDigest}
          onChange={(v) => update('weeklyDigest', v)}
        />
      </section>

      <section className="admin-atmosphere__settings-section">
        <header className="admin-atmosphere__settings-head">
          <h3>매장 메모</h3>
          <p>팀만 보는, 작은 메모</p>
        </header>
        <div className="admin-atmosphere__field" style={{ flexDirection: 'column' }}>
          <div className="admin-atmosphere__field-text" style={{ width: '100%' }}>
            <strong>오늘의 한 줄</strong>
            <span>포장 방식, 응대 멘트, 시즌 컨셉 등 자유롭게 적어 두세요.</span>
            <textarea
              className="admin-atmosphere__input"
              rows={4}
              placeholder="예: 이번 주는 따뜻한 앰버 톤 포장지로 통일합니다."
              value={settings.shopMemo}
              onChange={(e) => update('shopMemo', e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="admin-atmosphere__settings-section">
        <header className="admin-atmosphere__settings-head">
          <h3>운영 정보</h3>
          <p>기본 정보 — 변경은 개발 설정에서 관리됩니다</p>
        </header>
        <div className="admin-atmosphere__field">
          <div className="admin-atmosphere__field-text">
            <strong>브랜드명</strong>
            <span>LUMIJEONG · Curated Lighting</span>
          </div>
        </div>
        <div className="admin-atmosphere__field">
          <div className="admin-atmosphere__field-text">
            <strong>고객센터</strong>
            <span>평일 10:00 – 18:00 · lumijeong@example.com</span>
          </div>
        </div>
        <div className="admin-atmosphere__field">
          <div className="admin-atmosphere__field-text">
            <strong>배송 안내</strong>
            <span>10만원 이상 무료 배송 · 2–3영업일 출고</span>
          </div>
        </div>
      </section>

      <div className="admin-atmosphere__actions">
        <button type="button" className="admin-atmosphere__save" onClick={handleSave}>
          설정 저장
        </button>
        {saved ? (
          <p className="admin-atmosphere__saved-msg" role="status">
            이 브라우저에 저장했습니다.
          </p>
        ) : null}
      </div>

      <blockquote className="admin-atmosphere__quote" style={{ marginTop: '1.75rem' }}>
        “스위치 하나가 누군가의 하루를 바꿉니다. 그래서 우리는 조명을
        ‘상품’이 아니라 ‘선물’처럼 다룹니다.”
      </blockquote>
    </div>
  )
}
