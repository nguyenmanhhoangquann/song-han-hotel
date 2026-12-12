'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, type KeyboardEvent } from 'react'
import { Bell, ExternalLink, LogOut, Menu, Search } from 'lucide-react'
import { AppSidebar, NAV_ITEMS } from '@/components/hotel/app-sidebar'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button, buttonVariants } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useAuth } from '@/lib/hotel/auth'
import { ROLE_LABELS, TODAY } from '@/lib/hotel/constants'
import { useHotelData } from '@/lib/hotel/store'

export function TopBar() {
  const pathname = usePathname()
  const pageTitle = NAV_ITEMS.find((item) => pathname.startsWith(item.href))?.label ?? NAV_ITEMS[0].label

  return (
    <header className="sticky top-3 z-30 mx-4 mt-3 flex h-[60px] items-center gap-3 rounded-[16px] border border-[#D5E0F2] bg-white px-4 shadow-sm md:mx-6 md:gap-4 md:px-5 lg:mx-7">
      <div className="hidden items-center gap-2 md:flex">
        <span className="size-2 rounded-full bg-[#EB5F28]" aria-hidden />
        <p className="shrink-0 font-serif text-lg font-bold text-[#102A5C]">{pageTitle}</p>
      </div>
      <GlobalSearch />
      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/"
          className={buttonVariants({
            size: 'sm',
            className: 'rounded-full bg-[#EB5F28] px-4 text-white hover:bg-[#d6501c]',
          })}
        >
          <ExternalLink aria-hidden />
          <span className="hidden md:inline">Trang khách</span>
          <span className="sr-only md:hidden">Trang khách</span>
        </Link>
        <NotificationsMenu />
        <ProfileMenu />
        <MobileNav />
      </div>
    </header>
  )
}

function MobileNav() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger render={<Button variant="ghost" size="icon" className="lg:hidden" aria-label="Mở menu điều hướng" />}>
        <Menu />
      </SheetTrigger>
      <SheetContent side="right" showCloseButton={false} className="w-[248px] max-w-[82vw] border-l-0 bg-[#102A5C] p-0 text-white">
        <SheetHeader className="sr-only">
          <SheetTitle>Menu điều hướng</SheetTitle>
        </SheetHeader>
        <AppSidebar onNavigate={() => setIsOpen(false)} />
      </SheetContent>
    </Sheet>
  )
}

function GlobalSearch() {
  const { customers, bookings, rooms } = useHotelData()
  const [query, setQuery] = useState('')
  const term = query.trim().toLowerCase()

  const customerResults = term
    ? (customers ?? []).filter((customer) => customer.name.toLowerCase().includes(term) || customer.phone.includes(term)).slice(0, 4)
    : []
  const bookingResults = term ? (bookings ?? []).filter((booking) => booking.code.toLowerCase().includes(term)).slice(0, 4) : []
  const roomResults = term ? (rooms ?? []).filter((room) => room.number.includes(term)).slice(0, 4) : []
  const hasResults = customerResults.length + bookingResults.length + roomResults.length > 0

  function clearSearch() {
    setQuery('')
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === 'Escape') clearSearch()
  }

  return (
    <div className="relative min-w-0 flex-1 md:max-w-md">
      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Tìm mã đặt phòng, khách, số phòng"
        aria-label="Tìm kiếm nhanh"
        className="h-9 rounded-[10px] border-[#C5D4EC] bg-white pl-9 shadow-2xs"
      />
      {term && (
        <div className="absolute top-full right-0 left-0 z-40 mt-1 max-h-80 overflow-y-auto rounded-lg border bg-popover p-1 shadow-md">
          {hasResults ? (
            <ul className="space-y-0.5">
              {customerResults.map((customer) => (
                <SearchResultLink key={customer.id} href="/customers" title={customer.name} meta={`Khách hàng · ${customer.phone}`} onSelect={clearSearch} />
              ))}
              {bookingResults.map((booking) => (
                <SearchResultLink key={booking.id} href="/bookings" title={booking.code} meta="Đặt phòng" onSelect={clearSearch} />
              ))}
              {roomResults.map((room) => (
                <SearchResultLink key={room.id} href="/rooms" title={`Phòng ${room.number}`} meta="Phòng" onSelect={clearSearch} />
              ))}
            </ul>
          ) : (
            <p className="px-2.5 py-3 text-sm text-muted-foreground">Không tìm thấy kết quả phù hợp.</p>
          )}
        </div>
      )}
    </div>
  )
}

function SearchResultLink({ href, title, meta, onSelect }: { href: string; title: string; meta: string; onSelect: () => void }) {
  return (
    <li>
      <Link href={href} onClick={onSelect} className="flex flex-col rounded-md px-2.5 py-2 text-sm hover:bg-muted">
        <span className="font-medium text-foreground">{title}</span>
        <span className="text-xs text-muted-foreground">{meta}</span>
      </Link>
    </li>
  )
}

function NotificationsMenu() {
  const { rooms, bookings } = useHotelData()
  const notifications: { id: string; text: string; href: string }[] = []

  const depositReportedCount = (bookings ?? []).filter((booking) => booking.status === 'deposit_reported').length
  const checkoutsToday = (bookings ?? []).filter((booking) => booking.status === 'checked_in' && booking.checkOut === TODAY).length
  const maintenanceCount = (rooms ?? []).filter((room) => room.status === 'maintenance').length

  if (depositReportedCount > 0)
    notifications.push({ id: 'deposit_reported', text: `${depositReportedCount} đơn khách báo đã chuyển cọc cần kiểm tra`, href: '/bookings' })
  if (checkoutsToday > 0) notifications.push({ id: 'checkout', text: `${checkoutsToday} khách trả phòng hôm nay`, href: '/bookings' })
  if (maintenanceCount > 0) notifications.push({ id: 'maintenance', text: `${maintenanceCount} phòng đang bảo trì`, href: '/rooms' })

  return (
    <Popover>
      <PopoverTrigger render={<Button variant="ghost" size="icon" className="relative" aria-label={`Thông báo, ${notifications.length} mục mới`} />}>
        <Bell />
        {notifications.length > 0 && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-destructive" aria-hidden />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-0">
        <div className="border-b px-3 py-2.5 text-sm font-semibold text-foreground">Thông báo</div>
        {notifications.length === 0 ? (
          <p className="p-4 text-sm text-muted-foreground">Không có thông báo mới.</p>
        ) : (
          <ul className="p-1">
            {notifications.map((item) => (
              <li key={item.id}>
                <Link href={item.href} className="block rounded-md px-2.5 py-2 text-sm hover:bg-muted">
                  {item.text}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </PopoverContent>
    </Popover>
  )
}

function ProfileMenu() {
  const { user, logout } = useAuth()
  if (!user) return null
  const initials = user.name.split(' ').slice(-2).map((word) => word[0]).join('')

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label="Menu tài khoản" />}>
        <Avatar className="size-7">
          <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">{initials}</AvatarFallback>
        </Avatar>
        <span className="hidden text-sm font-medium text-foreground lg:inline">{user.name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56 p-1">
        <div className="flex flex-col gap-0.5 px-2.5 py-2">
          <span className="text-sm font-semibold text-foreground">{user.name}</span>
          <span className="text-xs font-normal text-muted-foreground">
            {ROLE_LABELS[user.role]} · @{user.username}
          </span>
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void logout()} className="cursor-pointer text-destructive focus:text-destructive">
          <LogOut />
          Đăng xuất
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
