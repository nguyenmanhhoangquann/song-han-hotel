'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { GuestBookingDialog } from '@/components/home/guest-booking-dialog'
import { formatVnd } from '@/lib/home/content'
import { mapApiRoomToShowcaseRoom, type ShowcaseRoom } from '@/lib/home/rooms-catalog'
import { API_BASE_URL, apiRequest, getAuthToken } from '@/lib/hotel/api'
import type { Room, StaffUser } from '@/lib/hotel/types'

function RoomDetailDrawer({
  room,
  hasDateFilter,
  onClose,
  onBook,
}: {
  room: ShowcaseRoom
  hasDateFilter: boolean
  onClose: () => void
  onBook: (room: ShowcaseRoom) => void
}) {
  const [idx, setIdx] = useState(0)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="room-detail-title"
      className="fixed inset-0 z-[75] flex justify-end bg-black/25"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="flex h-dvh w-full max-w-[460px] transform-gpu flex-col border-l border-[#D5E0F2] bg-white text-[#102A5C] shadow-2xl animate-in slide-in-from-right duration-200 ease-out">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#DCE6F5] bg-[#F7FAFF] px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#EB5F28] uppercase">
              Chi tiết phòng nghỉ
            </p>
            <h3 id="room-detail-title" className="mt-0.5 font-serif text-2xl font-bold text-[#102A5C]">
              {room.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-[#526588] hover:bg-[#DCE6F5] hover:text-[#102A5C]"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* 3-photo gallery */}
          <div>
            <div className="relative aspect-[16/10] overflow-hidden rounded-[10px] bg-[#102A5C]">
              <img
                src={room.images[idx]}
                alt={`${room.imageAlt} — ảnh ${idx + 1}`}
                className="size-full object-cover"
              />
              <button
                type="button"
                aria-label="Ảnh trước"
                onClick={() => setIdx((i) => (i - 1 + room.images.length) % room.images.length)}
                className="absolute top-1/2 left-2.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#102A5C] shadow hover:bg-[#EB5F28] hover:text-white"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                onClick={() => setIdx((i) => (i + 1) % room.images.length)}
                className="absolute top-1/2 right-2.5 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#102A5C] shadow hover:bg-[#EB5F28] hover:text-white"
              >
                <ChevronRight className="size-5" />
              </button>
              <span className="absolute right-2.5 bottom-2.5 rounded-full bg-black/65 px-2.5 py-0.5 text-xs text-white">
                {idx + 1} / {room.images.length}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {room.images.map((src, i) => (
                <button
                  key={`${room.id}-d-${i}`}
                  type="button"
                  onClick={() => setIdx(i)}
                  className={
                    i === idx
                      ? 'aspect-[16/10] cursor-pointer overflow-hidden rounded-[6px] ring-2 ring-[#EB5F28]'
                      : 'aspect-[16/10] cursor-pointer overflow-hidden rounded-[6px] opacity-70 hover:opacity-100'
                  }
                >
                  <img src={src} alt="" className="size-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDECE4] px-3 py-1 text-xs font-semibold text-[#B84214]">
              <Users className="size-3.5" />
              Tối đa {room.capacity} khách
            </span>
            <span className="rounded-full bg-[#EAF1FB] px-3 py-1 text-xs font-medium text-[#475A7B]">
              Tầng {room.floor}
            </span>
            <span
              className={
                hasDateFilter
                  ? 'rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700'
                  : 'rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800'
              }
            >
              {hasDateFilter ? 'Còn trống cho ngày đã chọn' : 'Liên hệ để kiểm tra tình trạng'}
            </span>
          </div>

          <div className="rounded-[10px] border border-[#D5E0F2] bg-[#F7FAFF] p-4">
            <p className="text-xs font-semibold tracking-wider text-[#526588] uppercase">
              Mô tả & ghi chú phòng
            </p>
            <p className="mt-2 text-sm leading-relaxed text-[#334668] whitespace-pre-line">
              {room.description}
            </p>
          </div>

          <div className="rounded-[10px] border border-[#D5E0F2] bg-[#F3F7FD] p-4">
            <div className="flex items-baseline justify-between">
              <span className="text-xs font-semibold text-[#526588] uppercase">Giá mỗi đêm</span>
              <span className="font-serif text-2xl font-bold text-[#EB5F28] tabular-nums">
                {formatVnd(room.pricePerNight)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#475A7B]">
              Tiền cọc giữ phòng 50% (từ <strong>{formatVnd(Math.floor(room.pricePerNight / 2))}</strong> / 1 đêm).
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onClose()
              onBook(room)
            }}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#EB5F28] px-6 py-3.5 text-sm font-semibold tracking-wide text-white uppercase shadow-sm hover:bg-[#d6501c]"
          >
            Đặt phòng ngay
            <ArrowRight className="size-4" />
          </button>
        </div>
      </div>
    </div>
  )
}

function EditorialRoomCard({
  room,
  index,
  hasValidDateFilter,
  onDetail,
  onBook,
}: {
  room: ShowcaseRoom
  index: number
  hasValidDateFilter: boolean
  onDetail: (room: ShowcaseRoom) => void
  onBook: (room: ShowcaseRoom) => void
}) {
  const [photoIdx, setPhotoIdx] = useState(0)
  const totalPhotos = room.images.length
  const depositPerNight = Math.floor(room.pricePerNight / 2)
  const orderLabel = String(index + 1).padStart(2, '0')

  return (
    <article className="group flex flex-col">
      {/* Tall editorial portrait photo frame with inline 3-photo switcher */}
      <div className="relative aspect-[4/4.6] overflow-hidden rounded-[20px] bg-[#102A5C] shadow-[0_14px_36px_-18px_rgba(37,36,34,0.35)]">
        <img
          src={room.images[photoIdx] || room.image}
          alt={`${room.imageAlt} — ảnh ${photoIdx + 1}`}
          loading="lazy"
          onClick={() => onDetail(room)}
          className="size-full cursor-pointer transform-gpu object-cover transition-transform duration-700 ease-out will-change-transform group-hover:scale-[1.04]"
        />

        {/* Subtle top & bottom gradient scrims for crisp legibility */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-black/45 to-transparent"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/65 via-black/20 to-transparent"
        />

        {/* Top floating glass metadata */}
        <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
          <span className="rounded-full border border-white/20 bg-black/35 px-3 py-1 text-[11px] font-semibold tracking-[0.2em] text-white/95 uppercase backdrop-blur-md">
            {orderLabel} · {room.category}
          </span>

          {hasValidDateFilter ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/35 bg-black/40 px-3 py-1 text-[11px] font-semibold text-emerald-200 backdrop-blur-md">
              <span className="size-1.5 rounded-full bg-emerald-400" />
              Còn trống
            </span>
          ) : (
            <span className="rounded-full border border-white/20 bg-black/35 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
              P.{room.number} · Tầng {room.floor}
            </span>
          )}
        </div>

        {/* Hover left/right arrows for inline photo browsing */}
        {totalPhotos > 1 && (
          <>
            <button
              type="button"
              aria-label="Ảnh trước"
              onClick={(e) => {
                e.stopPropagation()
                setPhotoIdx((i) => (i - 1 + totalPhotos) % totalPhotos)
              }}
              className="absolute top-1/2 left-3 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/35 text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover:opacity-100 hover:bg-[#EB5F28]"
            >
              <ChevronLeft className="size-4" />
            </button>
            <button
              type="button"
              aria-label="Ảnh tiếp theo"
              onClick={(e) => {
                e.stopPropagation()
                setPhotoIdx((i) => (i + 1) % totalPhotos)
              }}
              className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/35 text-white opacity-0 backdrop-blur-md transition-all duration-200 group-hover:opacity-100 hover:bg-[#EB5F28]"
            >
              <ChevronRight className="size-4" />
            </button>
          </>
        )}

        {/* Bottom-of-photo glass price tag + hairline photo progress indicators */}
        <div className="absolute inset-x-4 bottom-4 flex flex-col gap-3">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium tracking-[0.14em] text-white/80 uppercase">
                Tối đa {room.capacity} khách · Cọc 50% ({formatVnd(depositPerNight)})
              </p>
              <p className="mt-0.5 flex items-baseline gap-1.5 text-white">
                <span className="font-serif text-2xl font-bold tracking-tight tabular-nums">
                  {formatVnd(room.pricePerNight)}
                </span>
                <span className="text-xs text-white/80">/ đêm</span>
              </p>
            </div>
          </div>

          {totalPhotos > 1 && (
            <div className="flex gap-1.5">
              {room.images.map((_, idx) => (
                <button
                  key={`${room.id}-bar-${idx}`}
                  type="button"
                  aria-label={`Xem ảnh ${idx + 1}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setPhotoIdx(idx)
                  }}
                  className={
                    idx === photoIdx
                      ? 'h-[3px] flex-1 cursor-pointer rounded-full bg-white transition-all'
                      : 'h-[3px] flex-1 cursor-pointer rounded-full bg-white/35 transition-all hover:bg-white/70'
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Frameless editorial details below the photo (warm canvas, no generic box) */}
      <div className="flex flex-1 flex-col px-1 pt-5">
        <div className="flex items-center justify-between gap-2 text-xs text-[#526588]">
          <span className="font-semibold tracking-[0.16em] text-[#EB5F28] uppercase">
            Phòng {room.number} · {room.category}
          </span>
          {!hasValidDateFilter && (
            <span className="text-[11px] italic text-[#667A9E]">
              Chọn ngày để kiểm tra trống
            </span>
          )}
        </div>

        <h3
          onClick={() => onDetail(room)}
          className="mt-1.5 cursor-pointer font-serif text-[26px] leading-snug font-semibold text-[#102A5C] transition-colors group-hover:text-[#EB5F28]"
        >
          {room.name}
        </h3>

        {/* Editable room note/description managed by Admin & Receptionist */}
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#475A7B]">
          {room.description}
        </p>

        {/* Architectural hairline divider + boutique CTA row */}
        <div className="mt-auto pt-5">
          <div className="flex items-center justify-between gap-3 border-t border-[#CBD8EE] pt-4">
            <button
              type="button"
              onClick={() => onDetail(room)}
              className="group/link inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-[#102A5C] uppercase transition-colors hover:text-[#EB5F28]"
            >
              <span className="border-b border-[#102A5C]/40 pb-0.5 transition-colors group-hover/link:border-[#EB5F28]">
                Xem chi tiết
              </span>
            </button>

            <button
              type="button"
              onClick={() => onBook(room)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EB5F28] px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-white uppercase shadow-xs transition-colors duration-200 hover:bg-[#d6501c]"
            >
              Đặt phòng
              <ArrowUpRight className="size-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

export function RoomHighlights() {
  const router = useRouter()
  const [rooms, setRooms] = useState<ShowcaseRoom[]>([])
  const [currentUser, setCurrentUser] = useState<StaffUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Optional availability check inputs (only mark "Còn trống" when guest enters valid dates!)
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState('')

  const [detailRoom, setDetailRoom] = useState<ShowcaseRoom | null>(null)
  const [bookingRoom, setBookingRoom] = useState<ShowcaseRoom | null>(null)
  const [refreshTick, setRefreshTick] = useState(0)

  const hasValidDateFilter = Boolean(checkIn && checkOut && checkOut > checkIn)

  // Sync URL query params (from Hero quick booking) on initial mount
  useEffect(() => {
    if (typeof window === 'undefined') return
    const qs = new URLSearchParams(window.location.search)
    const qCheckIn = qs.get('checkIn')
    const qCheckOut = qs.get('checkOut')
    const qGuests = qs.get('guests')
    if (qCheckIn) setCheckIn(qCheckIn)
    if (qCheckOut) setCheckOut(qCheckOut)
    if (qGuests && Number(qGuests) > 0) setGuests(qGuests)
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

  useEffect(() => {
    let active = true
    async function loadRooms() {
      setIsLoading(true)
      setLoadError(null)
      try {
        const params = new URLSearchParams()
        if (hasValidDateFilter) {
          params.set('checkIn', checkIn)
          params.set('checkOut', checkOut)
        }
        if (guests && Number(guests) > 0) {
          params.set('guests', String(Number(guests)))
        }
        const qs = params.toString()
        const res = await fetch(`${API_BASE_URL}/api/public/rooms${qs ? `?${qs}` : ''}`)
        if (!res.ok) throw new Error('Không thể tải danh sách phòng từ backend.')
        const data = (await res.json()) as Room[]
        if (active) {
          const mapped = data.map(mapApiRoomToShowcaseRoom)
          setRooms(mapped)
          if (typeof window !== 'undefined' && getAuthToken()) {
            const bookParam = new URLSearchParams(window.location.search).get('book')
            if (bookParam) {
              const target = mapped.find((r) => r.id === bookParam)
              if (target) setBookingRoom(target)
            }
          }
        }
      } catch {
        if (active) {
          setLoadError('Không kết nối được tới máy chủ backend Flask (cổng 5000).')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void loadRooms()
    return () => {
      active = false
    }
  }, [checkIn, checkOut, guests, hasValidDateFilter, refreshTick])

  // On homepage: show up to 3 representative rooms (1 per category when no date filter, or up to 6 matching when filtering)
  const featuredRooms = useMemo(() => {
    if (hasValidDateFilter || guests) return rooms.slice(0, 6)
    const seen = new Set<string>()
    const picks: ShowcaseRoom[] = []
    for (const r of rooms) {
      if (!seen.has(r.category)) {
        seen.add(r.category)
        picks.push(r)
      }
    }
    return picks.length > 0 ? picks : rooms.slice(0, 3)
  }, [rooms, hasValidDateFilter, guests])

  function handleBookClick(selected: ShowcaseRoom) {
    if (!getAuthToken()) {
      router.push(`/register?room=${encodeURIComponent(selected.id)}`)
      return
    }
    setBookingRoom(selected)
  }

  return (
    <section
      id="explore-rooms"
      aria-labelledby="explore-rooms-title"
      className="scroll-mt-20 bg-[#F3F7FD] py-20 sm:py-24"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold tracking-[0.22em] text-[#EB5F28] uppercase">
              Phòng nghỉ
            </p>
            <h2
              id="explore-rooms-title"
              className="mt-2 font-serif text-4xl font-bold tracking-tight text-[#102A5C] uppercase sm:text-5xl"
            >
              Các hạng phòng tiêu biểu
            </h2>
            <p className="mt-2 max-w-2xl font-sans text-base text-[#475A7B]">
              Chọn ngày nhận/trả và số khách để kiểm tra phòng trống thực tế theo lịch, hoặc xem
              nhanh các hạng phòng trước khi đặt.
            </p>
          </div>

          <Link
            href="/phong"
            className="inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-[#EB5F28] px-5 py-3 text-sm font-semibold tracking-wide text-white uppercase shadow-xs transition-colors hover:bg-[#d6501c]"
          >
            Xem tất cả phòng
            <ArrowRight className="size-4" />
          </Link>
        </div>

        {/* Optional date & guest availability filter */}
        <div className="mt-8 grid gap-3 rounded-[12px] border border-[#D5E0F2] bg-white p-4 shadow-2xs sm:grid-cols-4 sm:items-end">
          <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="size-3.5 text-[#EB5F28]" />
              Ngày nhận phòng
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
              Ngày trả phòng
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

          <div className="flex items-center justify-between gap-2 rounded-[8px] bg-[#F3F7FD] px-3.5 py-2.5 text-xs">
            <span className="font-medium text-[#475A7B]">
              {hasValidDateFilter
                ? `Tìm thấy ${rooms.length} phòng trống`
                : 'Chưa chọn ngày ở'}
            </span>
            {(checkIn || checkOut || guests) && (
              <button
                type="button"
                onClick={() => {
                  setCheckIn('')
                  setCheckOut('')
                  setGuests('')
                }}
                className="cursor-pointer font-semibold text-[#EB5F28] hover:underline"
              >
                Xóa lọc
              </button>
            )}
          </div>
        </div>

        {/* Scannable room cards grid */}
        {isLoading ? (
          <div className="mt-10 flex items-center justify-center gap-2 py-12 text-base text-[#475A7B]">
            <LoaderCircle className="size-5 animate-spin text-[#EB5F28]" />
            Đang tải danh sách phòng…
          </div>
        ) : loadError ? (
          <div className="mt-10 rounded-[10px] border border-red-200 bg-red-50 p-8 text-center text-sm text-red-700">
            {loadError}
          </div>
        ) : featuredRooms.length === 0 ? (
          <div className="mt-10 rounded-[10px] border border-[#D5E0F2] bg-white p-10 text-center">
            <p className="text-base text-[#475A7B]">
              Không có phòng trống phù hợp cho khoảng ngày và số khách bạn đã chọn.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid gap-x-8 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
            {featuredRooms.map((room, index) => (
              <EditorialRoomCard
                key={room.id}
                room={room}
                index={index}
                hasValidDateFilter={hasValidDateFilter}
                onDetail={setDetailRoom}
                onBook={handleBookClick}
              />
            ))}
          </div>
        )}

        {detailRoom && (
          <RoomDetailDrawer
            room={detailRoom}
            hasDateFilter={hasValidDateFilter}
            onClose={() => setDetailRoom(null)}
            onBook={handleBookClick}
          />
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
    </section>
  )
}
