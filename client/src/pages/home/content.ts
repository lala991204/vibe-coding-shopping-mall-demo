import { PRODUCT_CATEGORIES, type ProductCategory } from '@/lib/api'

export type LookbookItem = {
  no: string
  eyebrow: string
  title: string
  copy: string
  image: string
}

export function homeCategorySectionId(category: ProductCategory): string {
  return `category-${category}`
}

/** Unsplash CDN — auto=format&fit=crop 권장 */
export function unsplashImage(photoId: string, width: number): string {
  return `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=${width}&q=80`
}

export const NAV_CATEGORIES = PRODUCT_CATEGORIES.map((label) => ({
  label,
  category: label,
  href: `/#${homeCategorySectionId(label)}`,
})) as ReadonlyArray<{
  label: ProductCategory
  category: ProductCategory
  href: string
}>

/**
 * 조명 무드 — Unsplash (CDN 200 응답 확인된 id만 사용)
 * @see https://images.unsplash.com/photo-…?w=200 HEAD 테스트
 */
export const LOOKBOOK: LookbookItem[] = [
  {
    no: '01',
    eyebrow: 'LIVING ROOM',
    title: '거실에 내리는, 첫 번째 빛',
    copy: '펜던트 하나로 천장의 높이와 소파의 거리가 달라집니다. 밝기를 낮추면 집은 곧장 대화 모드로 바뀝니다.',
    image: unsplashImage('photo-1600585154340-be6161a56a0c', 1600),
  },
  {
    no: '02',
    eyebrow: 'DINING TABLE',
    title: '식탁 위, 두 사람의 온도',
    copy: '따뜻한 색온도의 조명 아래 음식보다 분위기가 먼저 맛을 냅니다. 오늘의 저녁을 기억에 남게 하는 가장 쉬운 방법.',
    image: unsplashImage('photo-1586023492125-27b2c045efd7', 1600),
  },
  {
    no: '03',
    eyebrow: 'NIGHT DESK',
    title: '끄지 않는 밤의 레이어',
    copy: '메인 조명은 끄고 탁상등만 남겨 두세요. 집중과 휴식이 한 공간 안에서 겹쳐지는 순간, 밤이 길어집니다.',
    image: unsplashImage('photo-1507473885765-e6ed057f782c', 1600),
  },
  {
    no: '04',
    eyebrow: 'SCULPTURAL LIGHT',
    title: '조명이 오브제가 되는 순간',
    copy: '켜져 있을 때는 빛을, 꺼져 있을 때는 실루엣을 담당합니다. 공간의 중심은 항상 하나면 충분합니다.',
    image: unsplashImage('photo-1615529328331-f8917597711f', 1600),
  },
]

export const HERO_IMAGE = unsplashImage('photo-1555041469-a586c61ea9bc', 1800)

export const HERO_LEAD =
  '스위치를 켜는 순간, 평범한 공간이 당신만의 무대가 됩니다.'
