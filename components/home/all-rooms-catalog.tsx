'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Search,
  Users,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { GuestBookingDialog } from '@/components/home/guest-booking-dialog'
import { formatVnd } from '@/lib/home/content'
import { mapApiRoomToShowcaseRoom, type ShowcaseRoom } from '@/lib/home/rooms-catalog'
import { API_BASE_URL, apiRequest, getAuthToken } from '@/lib/hotel/api'
import type { Room, StaffUser } from '@/lib/hotel/types'

type RoomFilterCategory = 'Tất cả' | 'Standard' | 'Deluxe' | 'Family'
const CATEGORIES: readonly RoomFilterCategory[] = ['Tất cả', 'Standard', 'Deluxe', 'Family']

function CatalogRoomRow({
  room,
  reversed,
  hasValidDateFilter,
  onBook,
}: {
  room: ShowcaseRoom
  reversed: boolean
  hasValidDateFilter: boolean
  onBook: (room: ShowcaseRoom) => void
}) {
  const [slideIndex, setSlideIndex] = useState(0)
  const totalSlides = room.images.length
  const depositPerNight = Math.floor(room.pricePerNight / 2)

  return (
    <article className="grid items-center gap-8 overflow-hidden rounded-[14px] border border-[#D5E0F2] bg-white p-5 shadow-xs md:p-7 lg:grid-cols-12 lg:gap-10">
      <div className={reversed ? 'lg:order-2 lg:col-span-7' : 'lg:col-span-7'}>
        <div className="group relative aspect-[16/10] overflow-hidden rounded-[12px] bg-[#102A5C]">
          <img
            src={room.images[slideIndex]}
            alt={`${room.imageAlt} — ảnh ${slideIndex + 1}`}
            loading="lazy"
            className="size-full transform-gpu object-cover transition-transform duration-300 ease-out will-change-transform group-hover:scale-[1.03]"
          />
          <span className="absolute top-3.5 left-3.5 rounded-full bg-[#102A5C]/85 px-3.5 py-1 text-xs font-semibold tracking-wider text-white uppercase">
            Phòng {room.number} · {room.category}
          </span>
          <span className="absolute top-3.5 right-3.5 rounded-full bg-black/60 px-3 py-1 text-xs font-medium text-white tabular-nums">
            {slideIndex + 1} / {totalSlides}
          </span>
          <button
            type="button"
            onClick={() => setSlideIndex((i) => (i - 1 + totalSlides) % totalSlides)}
            aria-label="Ảnh trước"
            className="absolute top-1/2 left-3 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#102A5C] shadow-md transition-colors hover:bg-[#EB5F28] hover:text-white"
          >
            <ChevronLeft className="size-5" />
          </button>
          <button
            type="button"
            onClick={() => setSlideIndex((i) => (i + 1) % totalSlides)}
            aria-label="Ảnh tiếp theo"
            className="absolute top-1/2 right-3 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#102A5C] shadow-md transition-colors hover:bg-[#EB5F28] hover:text-white"
          >
            <ChevronRight className="size-5" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {room.images.map((imgUrl, idx) => (
            <button
              key={`${room.id}-cat-thumb-${idx}`}
              type="button"
              onClick={() => setSlideIndex(idx)}
              className={
                idx === slideIndex
                  ? 'aspect-[16/10] cursor-pointer overflow-hidden rounded-[8px] ring-2 ring-[#EB5F28] ring-offset-2'
                  : 'aspect-[16/10] cursor-pointer overflow-hidden rounded-[8px] opacity-70 transition-opacity hover:opacity-100'
              }
            >
              <img src={imgUrl} alt="" loading="lazy" className="size-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      <div className={reversed ? 'lg:order-1 lg:col-span-5' : 'lg:col-span-5'}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDECE4] px-3 py-1 text-xs font-semibold text-[#B84214]">
            <Users className="size-3.5" />
            Tối đa {room.capacity} khách
          </span>
          <span className="rounded-full bg-[#EAF1FB] px-3 py-1 text-xs font-medium text-[#475A7B]">
            Tầng {room.floor}
          </span>
          <span
            className={
              hasValidDateFilter
                ? 'rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700'
                : 'rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800'
            }
          >
            {hasValidDateFilter ? 'Còn trống cho ngày đã chọn' : 'Liên hệ để kiểm tra tình trạng'}
          </span>
        </div>

        <h2 className="mt-4 font-serif text-3xl leading-tight font-bold text-[#102A5C]">
          {room.name}
        </h2>
        <div aria-hidden className="mt-3 h-[2px] w-12 bg-[#EB5F28]" />
        <p className="mt-4 font-sans text-base leading-relaxed text-[#475A7B] whitespace-pre-line">
          {room.description}
        </p>

        <div className="mt-6 rounded-[10px] border border-[#D5E0F2] bg-[#F3F7FD] p-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-[#526588] uppercase">
              Giá phòng / đêm
            </span>
            <p className="flex items-baseline gap-1">
              <span className="font-serif text-2xl font-bold text-[#EB5F28] tabular-nums">
                {formatVnd(room.pricePerNight)}
              </span>
              <span className="text-sm text-[#526588]">/ đêm</span>
            </p>
          </div>
          <p className="mt-1.5 text-xs text-[#475A7B]">
            Đặt cọc giữ phòng <strong>50%</strong> (từ{' '}
            <strong className="text-[#102A5C]">{formatVnd(depositPerNight)}</strong> cho 1 đêm).
          </p>
        </div>

        <div className="mt-5">
          <button
            type="button"
            onClick={() => onBook(room)}
            className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#EB5F28] px-6 py-3.5 text-sm font-semibold tracking-wide text-white uppercase shadow-sm transition-colors hover:bg-[#d6501c]"
          >
            Đặt phòng ngay
            <ArrowRight aria-hidden className="size-4" />
          </button>
        </div>
      </div>
    </article>
  )
}

export function AllRoomsCatalog() {
  const router = useRouter()
  const [rooms, setRooms] = useState<ShowcaseRoom[]>([])
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<RoomFilterCategory>('Tất cả')
  const [query, setQuery] = useState('')
  const [bookingRoom, setBookingRoom] = useState<ShowcaseRoom | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const hasValidDateFilter = Boolean(checkIn && checkOut && checkOut > checkIn)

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

  useEffect(() => {
    let active = true
    async function load() {
      setIsLoading(true)
      setLoadError(null)
      try {
        const params = new URLSearchParams()
        if (hasValidDateFilter) {
          params.set('checkIn', checkIn)
          params.set('checkOut', checkOut)
        }
        if (guests && Number(guests) > 0) params.set('guests', String(Number(guests)))
        const qs = params.toString()
        const res = await fetch(`${API_BASE_URL}/api/public/rooms${qs ? `?${qs}` : ''}`)
        if (!res.ok) throw new Error('Không tải được danh sách phòng.')
        const data = (await res.json()) as Room[]
        if (active) setRooms(data.map(mapApiRoomToShowcaseRoom))
      } catch {
        if (active) setLoadError('Không kết nối được tới máy chủ backend Flask (cổng 5000).')
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [checkIn, checkOut, guests, hasValidDateFilter, refreshTick])

  const filteredRooms = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rooms.filter((r) => {
      const matchCat = selectedCategory === 'Tất cả' || r.category === selectedCategory
      const matchQ =
        !q ||
        r.name.toLowerCase().includes(q) ||
        r.number.toLowerCase().includes(q) ||
        r.category.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q)
      return matchCat && matchQ
    })
  }, [rooms, selectedCategory, query])

  function handleBookClick(selected: ShowcaseRoom) {
    if (!getAuthToken()) {
      router.push(`/register?room=${encodeURIComponent(selected.id)}`)
      return
    }
    setBookingRoom(selected)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pt-28 pb-20 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#EB5F28] uppercase hover:underline"
          >
            <ArrowLeft className="size-3.5" />
            Quay lại trang chủ
          </Link>
          <h1 className="mt-2 font-serif text-4xl font-bold text-[#102A5C] uppercase sm:text-5xl">
            Tất cả phòng nghỉ ({filteredRooms.length})
          </h1>
          <p className="mt-2 text-base text-[#475A7B]">
            Nhập ngày nhận/trả và số khách để kiểm tra phòng còn trống theo lịch thực tế.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="mt-8 space-y-4 rounded-[12px] border border-[#D5E0F2] bg-white p-5 shadow-2xs">
        <div className="grid gap-3 sm:grid-cols-4">
          <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5 text-[#EB5F28]" />
              Nhận phòng
            </span>
            <input
              type="date"
              value={checkIn}
              onChange={(e) => setCheckIn(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5 text-[#EB5F28]" />
              Trả phòng
            </span>
            <input
              type="date"
              min={checkIn || undefined}
              value={checkOut}
              onChange={(e) => setCheckOut(e.target.value)}
              className="mt-1.5 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
            <span className="inline-flex items-center gap-1">
              <Users className="size-3.5 text-[#EB5F28]" />
              Số khách
            </span>
            <input
              type="number"
              min={1}
              max={4}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              placeholder="Tất cả"
              className="mt-1.5 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
            />
          </label>
          <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
            <span className="inline-flex items-center gap-1">
              <Search className="size-3.5 text-[#EB5F28]" />
              Tìm kiếm
            </span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Số phòng, hạng..."
              className="mt-1.5 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE6F5] pt-3">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={
                  selectedCategory === cat
                    ? 'cursor-pointer rounded-[10px] bg-[#EB5F28] px-4 py-2 text-xs font-semibold text-white uppercase'
                    : 'cursor-pointer rounded-[10px] border border-[#C5D4EC] bg-[#F7FAFF] px-4 py-2 text-xs font-semibold text-[#334668] uppercase hover:border-[#EB5F28] hover:text-[#EB5F28]'
                }
              >
                {cat}
              </button>
            ))}
          </div>
          {(checkIn || checkOut || guests || query || selectedCategory !== 'Tất cả') && (
            <button
              type="button"
              onClick={() => {
                setCheckIn('')
                setCheckOut('')
                setGuests('')
                setQuery('')
                setSelectedCategory('Tất cả')
              }}
              className="cursor-pointer text-xs font-semibold text-[#EB5F28] hover:underline"
            >
              Xóa tất cả bộ lọc
            </button>
          )}
        </div>
      </div>

      {/* Rooms list */}
      {isLoading ? (
        <div className="mt-12 flex items-center justify-center gap-2 py-12 text-base text-[#475A7B]">
          <LoaderCircle className="size-5 animate-spin text-[#EB5F28]" />
          Đang tải danh sách phòng…
        </div>
      ) : loadError ? (
        <div className="mt-12 rounded-[10px] border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
          {loadError}
        </div>
      ) : filteredRooms.length === 0 ? (
        <div className="mt-12 rounded-[10px] border border-[#D5E0F2] bg-white p-10 text-center text-base text-[#475A7B]">
          Không có phòng phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <div className="mt-10 space-y-8">
          {filteredRooms.map((room, idx) => (
            <CatalogRoomRow
              key={room.id}
              room={room}
              reversed={idx % 2 === 1}
              hasValidDateFilter={hasValidDateFilter}
              onBook={handleBookClick}
            />
          ))}
        </div>
      )}

      {bookingRoom && (
        <GuestBookingDialog
          room={bookingRoom}
          currentUser={currentUser}
          initialCheckIn={hasValidDateFilter ? checkIn : undefined}
          initialCheckOut={hasValidDateFilter ? checkOut : undefined}
          initialGuests={guests ? Number(guests) : undefined}
          onBooked={() => setRefreshTick((n) => n + 1)}
          onClose={() => setBookingRoom(null)}
        />
      )}
    </div>
  )
}
