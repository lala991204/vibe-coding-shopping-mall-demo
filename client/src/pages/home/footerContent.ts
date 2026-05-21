export const FOOTER_BUSINESS = {
  tradeName: '루미정',
  representative: '오윤정',
  phone: '02-123-4567',
  fax: '02-123-5678',
  address: '12345 대한민국',
  businessNumber: '123-45-56789',
  mailOrderNumber: '제1234-대한민국-1234호',
  privacyOfficer: '오윤정',
  email: 'xxx@naver.com',
} as const

export const FOOTER_CS = {
  hoursWeekday: '평일 09:00 ~ 18:00',
  hoursWeekend: '토·일·공휴일 상담 가능',
} as const

export type FooterServiceLink = {
  label: string
  href: string
  emphasis?: boolean
}

export const FOOTER_SERVICE_LINKS: FooterServiceLink[] = [
  { label: '회사소개', href: '#about' },
  { label: '이용약관', href: '#terms' },
  { label: '개인정보처리방침', href: '#privacy', emphasis: true },
  { label: '이용안내', href: '#guide' },
]
