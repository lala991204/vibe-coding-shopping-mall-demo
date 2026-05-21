export type AdminNavIcon =
  | 'dashboard'
  | 'products'
  | 'orders'
  | 'customers'
  | 'analytics'
  | 'settings'

export type AdminNavItem = {
  label: string
  path: string
  icon: AdminNavIcon
  end?: boolean
}

export const ADMIN_NAV: AdminNavItem[] = [
  { label: '대시보드', path: '/admin', icon: 'dashboard', end: true },
  { label: '상품 관리', path: '/admin/products', icon: 'products' },
  { label: '주문 관리', path: '/admin/orders', icon: 'orders' },
  { label: '고객 관리', path: '/admin/customers', icon: 'customers' },
  { label: '분석', path: '/admin/analytics', icon: 'analytics' },
  { label: '설정', path: '/admin/settings', icon: 'settings' },
]
