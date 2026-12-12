'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BedDouble,
  CalendarDays,
  ExternalLink,
  Hotel,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'
import { useAuth } from '@/lib/hotel/auth'
import { HOTEL_NAME, ROLE_LABELS } from '@/lib/hotel/constants'
import { hasPermission, type Permission } from '@/lib/hotel/permissions'
import { useHotelData } from '@/lib/hotel/store'
import { cn } from '@/lib/utils'

interface NavItem {
  href: string
  label: string
  icon: LucideIcon
  permission?: Permission
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', label: 'Tổng quan', icon: LayoutDashboard, permission: 'dashboard:view' },
  { href: '/bookings', label: 'Đặt phòng', icon: CalendarDays },
  { href: '/rooms', label: 'Phòng nghỉ', icon: BedDouble },
  { href: '/customers', label: 'Khách hàng', icon: Users },
  { href: '/users', label: 'Tài khoản', icon: UserCog, permission: 'users:manage' },
]

interface AppSidebarProps {
  collapsed?: boolean
  onToggleCollapsed?: () => void
  onNavigate?: () => void
}

export function AppSidebar({ collapsed = false, onToggleCollapsed, onNavigate }: AppSidebarProps) {
  const pathname = usePathname()
  const { user } = useAuth()
  const { bookings } = useHotelData()
  const isAdmin = user?.role === 'admin'
  const visibleNavItems = NAV_ITEMS.filter(
    (item) => !item.permission || (user ? hasPermission(user.role, item.permission) : false),
  )
  const depositWaitingCount = (bookings ?? []).filter((b) => b.status === 'deposit_reported').length

  return (
    <nav
      aria-label="Điều hướng chính"
      className="flex h-full flex-col bg-gradient-to-b from-[#102A5C] via-[#0E2450] to-[#0A1A3B] text-[#F3F7FD]"
    >
      {/* Brand header */}
      <div
        className={cn(
          'flex h-[72px] items-center gap-3 border-b border-white/10 px-4',
          collapsed && 'justify-center px-2',
        )}
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-[#EB5F28] text-white shadow-[0_6px_18px_-4px_rgba(235,95,40,0.65)]">
          <Hotel className="size-5" aria-hidden />
        </span>
        {!collapsed && (
          <div className="min-w-0">
            <p className="truncate font-serif text-lg font-bold tracking-tight text-white">
              {HOTEL_NAME}
            </p>
            <p className="truncate text-[10px] font-semibold tracking-[0.24em] text-[#F7B296] uppercase">
              {isAdmin ? 'PMS · Quản trị' : 'PMS · Bàn lễ tân'}
            </p>
          </div>
        )}
      </div>

      {/* Role identity card with live shift pulse */}
      {!collapsed && user && (
        <div className="mx-3.5 mt-4 rounded-[14px] border border-white/12 bg-white/[0.06] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wider uppercase',
                isAdmin ? 'bg-[#EB5F28]/25 text-[#FFD1BC]' : 'bg-white/12 text-white/90',
              )}
            >
              {isAdmin ? <ShieldCheck className="size-3" aria-hidden /> : <UserRound className="size-3" aria-hidden />}
              {ROLE_LABELS[user.role]}
            </span>
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-300">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Đang trực
            </span>
          </div>
          <p className="mt-2 truncate text-sm font-semibold text-white">{user.name}</p>
          <p className="truncate text-xs text-white/55">@{user.username}</p>
        </div>
      )}

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3.5 py-5">
        {!collapsed && (
          <p className="mb-2.5 px-2.5 text-[10px] font-semibold tracking-[0.22em] text-white/45 uppercase">
            Điều hành khách sạn
          </p>
        )}
        <ul className="space-y-1.5">
          {visibleNavItems.map((item) => {
            const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`)
            const showBadge = item.href === '/bookings' && depositWaitingCount > 0
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  aria-current={isActive ? 'page' : undefined}
                  title={collapsed ? item.label : undefined}
                  className={cn(
                    'flex h-11 items-center gap-3 rounded-[12px] px-3.5 text-[14.5px] font-medium transition-all duration-150',
                    isActive
                      ? 'bg-[#EB5F28] text-white shadow-[0_8px_20px_-6px_rgba(235,95,40,0.75)]'
                      : 'text-white/80 hover:bg-white/[0.08] hover:text-white',
                    collapsed && 'justify-center px-0',
                  )}
                >
                  <item.icon className="size-[18px] shrink-0" aria-hidden />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && showBadge && (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums',
                        isActive ? 'bg-white/25 text-white' : 'bg-[#EB5F28] text-white',
                      )}
                    >
                      {depositWaitingCount}
                    </span>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      </div>

      {/* Bottom utility links */}
      <div className="space-y-1 border-t border-white/10 p-3">
        <Link
          href="/"
          onClick={onNavigate}
          title={collapsed ? 'Xem trang chủ' : undefined}
          className={cn(
            'flex h-9 items-center gap-3 rounded-[10px] px-3 text-xs font-medium text-white/70 transition-colors hover:bg-white/[0.07] hover:text-[#F7B296]',
            collapsed && 'justify-center px-0',
          )}
        >
          <ExternalLink className="size-4 shrink-0" aria-hidden />
          {!collapsed && <span className="truncate">Xem trang chủ khách</span>}
        </Link>

        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? 'Mở rộng thanh điều hướng' : 'Thu gọn thanh điều hướng'}
            className={cn(
              'flex h-9 w-full cursor-pointer items-center gap-3 rounded-[10px] px-3 text-xs font-medium text-white/60 transition-colors hover:bg-white/[0.07] hover:text-white',
              collapsed && 'justify-center px-0',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4 shrink-0" aria-hidden />
            ) : (
              <>
                <PanelLeftClose className="size-4 shrink-0" aria-hidden />
                <span>Thu gọn menu</span>
              </>
            )}
          </button>
        )}
      </div>
    </nav>
  )
}
