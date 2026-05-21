/** Portone(구 아임포트) JS SDK — `index.html`에서 iamport.js 로드 */
export interface IamportPaymentResponse {
  success: boolean
  error_msg?: string
  imp_uid?: string
  merchant_uid?: string
  paid_amount?: number
  pay_method?: string
  status?: string
}

export interface IamportPayRequestParams {
  pg?: string
  pay_method: string
  merchant_uid: string
  name: string
  amount: number
  buyer_email?: string
  buyer_name?: string
  buyer_tel?: string
  buyer_addr?: string
  buyer_postcode?: string
  m_redirect_url?: string
  vbank_due?: string
  notice_url?: string
}

export interface IamportInstance {
  init: (impCode: string) => void
  request_pay: (
    params: Record<string, unknown>,
    callback?: (response: IamportPaymentResponse) => void,
  ) => void
}

declare global {
  interface Window {
    IMP?: IamportInstance
  }
}

export {}
