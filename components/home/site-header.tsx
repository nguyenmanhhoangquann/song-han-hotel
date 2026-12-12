'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { MobileNav } from '@/components/home/mobile-nav'
import { homeNavItems } from '@/lib/home/content'
import { apiRequest, clearAuthToken, getAuthToken } from '@/lib/hotel/api'
import type { StaffUser } from '@/lib/hotel/types'
import { cn } from '@/lib/utils'

const SCROLL_THRESHOLD_PX = 24

export function SiteHeader() {
  const pathname = usePathname()
  const isHome = pathname === '/'
  const [isScrolled, setIsScrolled] = useState(false)
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null)

  useEffect(() => {
    const updateScrollState = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD_PX)
    updateScrollState()
    window.addEventListener('scroll', updateScrollState, { passive: true })
    return () => window.removeEventListener('scroll', updateScrollState)
  }, [])

  useEffect(() => {
    const token = getAuthToken()
    if (!token) return
    let active = true
    apiRequest<{ user: StaffUser }>('/api/auth/me')
      .then((res) => {
        if (active) setCurrentUser(res.user)
      })
      .catch(() => {
        if (active) setCurrentUser(null)
      })
    return () => {
      active = false
    }
  }, [])

  function handleLogout() {
    clearAuthToken()
    setCurrentUser(null)
    window.location.reload()
  }

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-200 motion-reduce:transition-none',
        isScrolled || !isHome
          ? 'bg-[#102A5C]/98 py-3 text-white shadow-md'
          : 'bg-gradient-to-b from-black/75 to-transparent py-5 text-white',
      )}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Link
          href={isHome ? '#top' : '/'}
          aria-label="Khách sạn Sông Hàn"
          className="group flex shrink-0 flex-col leading-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EB5F28]"
        >
          <span className="font-serif text-[28px] font-bold tracking-tight text-white transition-colors group-hover:text-[#F7B296] sm:text-[32px]">
            Khách sạn Sông Hàn
          </span>
          <span className="mt-1 text-xs font-semibold tracking-[0.26em] text-[#F7B296] uppercase">
            Đà Nẵng · Riverside Stay
          </span>
        </Link>

        <nav aria-label="Điều hướng chính" className="hidden md:block">
          <ul className="flex items-center gap-8 text-base font-medium text-white/95">
            {homeNavItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={isHome ? item.href : `/${item.href}`}
                  className="transition-colors hover:text-[#EB5F28] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#EB5F28]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2.5">
          {currentUser ? (
            <>
              {(currentUser.role === 'admin' || currentUser.role === 'staff') && (
                <Link
                  href={currentUser.role === 'admin' ? '/dashboard' : '/bookings'}
                  className="hidden rounded-[10px] border border-white/40 bg-black/25 px-4 py-2 text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:border-[#EB5F28] hover:text-[#F7B296] sm:inline-flex"
                >
                  Quản lý
                </Link>
              )}
              <span className="hidden text-sm font-medium text-[#F7B296] sm:inline">
                {currentUser.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="hidden cursor-pointer rounded-[10px] border border-white/35 px-3.5 py-2 text-xs font-semibold tracking-wide text-white uppercase transition-colors hover:border-[#EB5F28] hover:bg-[#EB5F28] sm:inline-flex"
              >
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link
                href="/register"
                className="hidden rounded-[10px] border border-white/40 bg-black/25 px-4 py-2 text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:border-[#EB5F28] hover:text-[#F7B296] sm:inline-flex"
              >
                Đăng ký
              </Link>
              <Link
                href="/login"
                className="hidden rounded-[10px] bg-[#EB5F28] px-5 py-2 text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#d6501c] sm:inline-flex"
              >
                Đăng nhập
              </Link>
            </>
          )}
          <MobileNav isHome={isHome} currentUser={currentUser} onLogout={handleLogout} />
        </div>
      </div>
    </header>
  )
}
