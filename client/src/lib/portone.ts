import type {
  IamportPayRequestParams,
  IamportPaymentResponse,
} from '@/types/iamport'
import type { PaymentMethodId } from '@/pages/checkout/checkoutOptions'

/** Portone(구 아임포트) 가맹점 식별코드 */
export const PORTONE_IMP_CODE = 'imp78232356'

/** PG사 코드 — Portone 콘솔에 등록한 PG와 맞춰 `.env`에서 설정 */
const PORTONE_PG =
  import.meta.env.VITE_PORTONE_PG?.trim() || 'html5_inicis'

/** `IMP.init` — SDK가 로드된 경우에만 true */
export function initPortone(): boolean {
  const imp = window.IMP
  if (!imp?.init) return false
  imp.init(PORTONE_IMP_CODE)
  return true
}

/** iamport.js 비동기 로드 대기 후 초기화 (최대 약 3초) */
export function waitForPortone(
  maxAttempts = 30,
  intervalMs = 100,
): Promise<boolean> {
  return new Promise((resolve) => {
    let attempts = 0

    const tryInit = () => {
      if (initPortone()) {
        resolve(true)
        return
      }
      attempts += 1
      if (attempts >= maxAttempts) {
        resolve(false)
        return
      }
      window.setTimeout(tryInit, intervalMs)
    }

    tryInit()
  })
}

/** 체크아웃 결제 수단 → Portone `pay_method` */
export function toImpPayMethod(method: PaymentMethodId): string {
  switch (method) {
    case 'card':
      return 'card'
    case 'bank_transfer':
      return 'vbank'
    case 'naver_pay':
      return 'naverpay'
    case 'kakao_pay':
      return 'kakaopay'
    default:
      return 'card'
  }
}

/** Portone `merchant_uid` (주문별 고유값) */
export function createMerchantUid(): string {
  const ts = Date.now()
  const rand = Math.random().toString(36).slice(2, 9)
  return `LJ-${ts}-${rand}`
}

export type RequestPortonePayInput = Omit<
  IamportPayRequestParams,
  'pg' | 'pay_method'
> & {
  pay_method: string
}

/** `IMP.request_pay` — 성공 시 응답 resolve, 실패·취소 시 reject */
export function requestPortonePay(
  params: RequestPortonePayInput,
): Promise<IamportPaymentResponse> {
  return new Promise((resolve, reject) => {
    const imp = window.IMP
    if (!imp?.request_pay) {
      reject(new Error('결제 모듈이 준비되지 않았습니다. 페이지를 새로고침해 주세요.'))
      return
    }
    if (!initPortone()) {
      reject(new Error('결제 모듈 초기화에 실패했습니다.'))
      return
    }

    imp.request_pay(
      { pg: PORTONE_PG, ...params },
      (response) => {
        if (response.success) {
          resolve(response)
          return
        }
        reject(new Error(response.error_msg ?? '결제가 취소되었습니다.'))
      },
    )
  })
}
