import type { ComponentType } from 'react'
import { NavLink } from 'react-router-dom'
import {
  IconNavAnalytics,
  IconNavCustomers,
  IconNavDashboard,
  IconNavOrders,
  IconNavProducts,
  IconNavSettings,
} from './AdminIcons'
import { ADMIN_NAV, type AdminNavIcon } from './nav'

const NAV_ICONS: Record<
  AdminNavIcon,
  ComponentType<{ className?: string }>
> = {
  dashboard: IconNavDashboard,
  products: IconNavProducts,
  orders: IconNavOrders,
  customers: IconNavCustomers,
  analytics: IconNavAnalytics,
  settings: IconNavSettings,
}

export function AdminSidebar() {
  return (
    <aside className="admin-sidebar" aria-label="관리자 메뉴">
      <nav className="admin-sidebar__nav">
        <ul className="admin-sidebar__list">
          {ADMIN_NAV.map((item) => {
            const Icon = NAV_ICONS[item.icon]
            return (
              <li key={item.path}>
                <NavLink
                  to={item.path}
                  end={item.end}
                  className={({ isActive }) =>
                    `admin-sidebar__link${isActive ? ' admin-sidebar__link--active' : ''}`
                  }
                >
                  <span className="admin-sidebar__icon" aria-hidden>
                    <Icon />
                  </span>
                  <span className="admin-sidebar__label">{item.label}</span>
                </NavLink>
              </li>
            )
          })}
        </ul>
      </nav>
    </aside>
  )
}
