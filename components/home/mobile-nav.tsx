'use client'

import Link from 'next/link'
import { Menu, X } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { homeNavItems } from '@/lib/home/content'
import type { StaffUser } from '@/lib/hotel/types'

interface MobileNavProps {
  isHome: boolean
  currentUser: StaffUser | null
  onLogout: () => void
}

export function MobileNav({ isHome, currentUser, onLogout }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)
  const toggleRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!isOpen) return

    function handleEscape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      setIsOpen(false)
      toggleRef.current?.focus()
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  function closeMenu() {
    setIsOpen(false)
  }

  return (
    <div className="md:hidden">
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={isOpen ? 'Đóng menu' : 'Mở menu'}
        onClick={() => setIsOpen((open) => !open)}
        className="flex size-10 items-center justify-center rounded-md text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {isOpen ? <X aria-hidden className="size-6" /> : <Menu aria-hidden className="size-6" />}
      </button>

      {isOpen && (
        <nav
          id={panelId}
          aria-label="Menu di động"
          className="absolute inset-x-0 top-full border-t border-white/10 bg-[#102A5C] text-white shadow-xl"
        >
          <ul className="flex flex-col px-4 py-4 sm:px-6">
            {homeNavItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={isHome ? item.href : `/${item.href}`}
                  onClick={closeMenu}
                  className="block py-3 text-base font-medium transition-colors hover:text-[#EB5F28]"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li className="flex flex-col gap-2.5 pt-3">
              {currentUser ? (
                <>
                  <p className="text-center text-sm font-medium text-[#F7B296]">
                    Xin chào, {currentUser.name}
                  </p>
                  {(currentUser.role === 'admin' || currentUser.role === 'staff') && (
                    <Link
                      href={currentUser.role === 'admin' ? '/dashboard' : '/bookings'}
                      onClick={closeMenu}
                      className="block w-full rounded-[10px] border border-white/30 px-5 py-3 text-center text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:border-[#EB5F28] hover:text-[#F7B296]"
                    >
                      Quản lý
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      closeMenu()
                      onLogout()
                    }}
                    className="block w-full cursor-pointer rounded-[10px] bg-[#EB5F28] px-5 py-3 text-center text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#d6501c]"
                  >
                    Đăng xuất
                  </button>
                </>
              ) : (
                <>
                  <Link
                    href="/register"
                    onClick={closeMenu}
                    className="block w-full rounded-[10px] border border-white/30 px-5 py-3 text-center text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:border-[#EB5F28] hover:text-[#F7B296]"
                  >
                    Đăng ký
                  </Link>
                  <Link
                    href="/login"
                    onClick={closeMenu}
                    className="block w-full rounded-[10px] bg-[#EB5F28] px-5 py-3 text-center text-sm font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#d6501c]"
                  >
                    Đăng nhập
                  </Link>
                </>
              )}
            </li>
          </ul>
        </nav>
      )}
    </div>
  )
}
