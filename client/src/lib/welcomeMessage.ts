import type { PublicUser } from './api'

export function getWelcomeMessage(user: PublicUser): string {
  if (user.user_type === 'admin') {
    return '관리자님 환영합니다.'
  }
  return `${user.name}님 환영합니다.`
}
