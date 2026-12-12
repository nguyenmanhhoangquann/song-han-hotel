'use client'

import { useRouter } from 'next/navigation'
import { ArrowRight, CalendarDays, Info, Star, Users } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { formatVnd } from '@/lib/home/content'
import { DEFAULT_HERO_IMAGE_URL, resolveMediaUrl } from '@/lib/home/rooms-catalog'
import { API_BASE_URL, getAuthToken } from '@/lib/hotel/api'
import type { Room } from '@/lib/hotel/types'

const TYPE_LABEL: Record<string, string> = {
  standard: 'Standard',
  superior: 'Superior',
  deluxe: 'Deluxe',
  family: 'Family',
  suite: 'Suite',
}

function getOffsetDateIso(daysFromToday: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysFromToday)
  const offsetMs = d.getTimezoneOffset() * 60 * 1000
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 10)
}

/** Find the optimal subset of rooms covering `guests` with fewest rooms first, then lowest price. */
function suggestGroupRooms(rooms: Room[], guests: number): Room[] | null {
  const activeRooms = rooms.filter((r) => r.status !== 'maintenance' && r.status !== 'inactive')
  let best: Room[] | null = null
  let bestCost = Number.POSITIVE_INFINITY

  function dfs(idx: number, picked: Room[], cap: number, cost: number) {
    if (cap >= guests) {
      if (
        !best ||
        picked.length < best.length ||
        (picked.length === best.length && cost < bestCost)
      ) {
        best = [...picked]
        bestCost = cost
      }
      return
    }
    if (idx >= activeRooms.length) return
    if (best && picked.length >= best.length) return

    // Include room idx
    picked.push(activeRooms[idx])
    dfs(idx + 1, picked, cap + activeRooms[idx].capacity, cost + activeRooms[idx].pricePerNight)
    picked.pop()

    // Skip room idx
    dfs(idx + 1, picked, cap, cost)
  }

  // Sort largest capacity first, then lowest price for fast pruning
  activeRooms.sort((a, b) => b.capacity - a.capacity || a.pricePerNight - b.pricePerNight)
  dfs(0, [], 0, 0)
  return best
}

export function HeroSection() {
  const router = useRouter()
  const [heroImageUrl, setHeroImageUrl] = useState(DEFAULT_HERO_IMAGE_URL)
  const [rooms, setRooms] = useState<Room[]>([])
  const [selectedRoomId, setSelectedRoomId] = useState('room-101')
  const [checkIn, setCheckIn] = useState(() => getOffsetDateIso(1))
  const [checkOut, setCheckOut] = useState(() => getOffsetDateIso(2))
  const [guests, setGuests] = useState(2)

  useEffect(() => {
    let active = true
    fetch(`${API_BASE_URL}/api/public/site-settings`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { heroImageUrl?: string } | null) => {
        if (active && data?.heroImageUrl) {
          setHeroImageUrl(resolveMediaUrl(data.heroImageUrl))
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    let active = true
    const params = new URLSearchParams()
    if (checkIn && checkOut && checkOut > checkIn) {
      params.set('checkIn', checkIn)
      params.set('checkOut', checkOut)
    }
    const qs = params.toString()
    fetch(`${API_BASE_URL}/api/public/rooms${qs ? `?${qs}` : ''}`)
      .then((res) => (res.ok ? res.json() : []))
      .then((data: Room[]) => {
        if (active && Array.isArray(data)) {
          setRooms(data)
          if (data.length > 0 && !data.some((r) => r.id === selectedRoomId)) {
            setSelectedRoomId(data[0].id)
          }
        }
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [checkIn, checkOut])

  const maxSingleRoomCap = useMemo(
    () => rooms.reduce((max, r) => Math.max(max, r.capacity), 4),
    [rooms],
  )
  const totalHotelCapacity = useMemo(
    () =>
      rooms
        .filter((r) => r.status !== 'maintenance' && r.status !== 'inactive')
        .reduce((sum, r) => sum + r.capacity, 0) || 22,
    [rooms],
  )

  const eligibleSingleRooms = useMemo(
    () => rooms.filter((r) => r.capacity >= guests),
    [rooms, guests],
  )

  const selectedRoom = useMemo(
    () =>
      eligibleSingleRooms.find((r) => r.id === selectedRoomId) ??
      eligibleSingleRooms[0] ??
      rooms[0],
    [eligibleSingleRooms, rooms, selectedRoomId],
  )

  const isGroupBooking = guests > maxSingleRoomCap
  const exceedsHotelCapacity = guests > totalHotelCapacity

  const groupSuggestion = useMemo(() => {
    if (!isGroupBooking || exceedsHotelCapacity || rooms.length === 0) return null
    return suggestGroupRooms(rooms, guests)
  }, [isGroupBooking, exceedsHotelCapacity, rooms, guests])

  const nights = useMemo(() => {
    if (!checkIn || !checkOut) return 1
    const ci = new Date(`${checkIn}T00:00:00`)
    const co = new Date(`${checkOut}T00:00:00`)
    return Math.max(1, Math.round((co.getTime() - ci.getTime()) / (24 * 60 * 60 * 1000)))
  }, [checkIn, checkOut])

  const groupNightlyTotal = groupSuggestion
    ? groupSuggestion.reduce((sum, r) => sum + r.pricePerNight, 0)
    : 0
  const estTotal = isGroupBooking
    ? nights * groupNightlyTotal
    : selectedRoom
      ? nights * selectedRoom.pricePerNight
      : 650000
  const estDeposit = Math.floor(estTotal / 2)

  function handleQuickBook(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (isGroupBooking) return
    const targetRoomId = selectedRoom?.id || selectedRoomId || 'room-101'
    if (!getAuthToken()) {
      router.push(`/register?room=${encodeURIComponent(targetRoomId)}`)
      return
    }
    const params = new URLSearchParams({
      book: targetRoomId,
      checkIn,
      checkOut,
      guests: String(guests),
    })
    router.push(`/?${params.toString()}#explore-rooms`)
  }

  return (
    <section
      id="top"
      aria-label="Giới thiệu Khách sạn Sông Hàn"
      className="relative flex min-h-[82vh] items-center overflow-hidden bg-[#0D224A] pt-28 pb-16 text-white"
    >
      {/* Bright, inviting daytime/golden-hour hotel photo with balanced scrim */}
      <img
        src={heroImageUrl || DEFAULT_HERO_IMAGE_URL}
        alt="Không gian nghỉ dưỡng sáng đẹp tại Khách sạn Sông Hàn Đà Nẵng"
        className="absolute inset-0 size-full object-cover object-center brightness-105 contrast-[1.03]"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/40 to-black/25"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/30"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Left: compact, crisp editorial headline */}
        <div className="lg:col-span-7">
          <p className="text-xs font-semibold tracking-[0.26em] text-white/95 uppercase sm:text-sm">
            KHÁCH SẠN SÔNG HÀN · ĐÀ NẴNG
          </p>
          <div aria-hidden className="mt-2.5 h-[3px] w-12 bg-[#EB5F28]" />

          <h1 className="mt-5 text-[38px] leading-[1.06] tracking-tight uppercase sm:text-[50px] lg:text-[58px]">
            <span className="block font-sans font-bold text-white drop-shadow-xs">
              KHÁM PHÁ ĐÀ NẴNG.
            </span>
            <span className="relative mt-1 inline-block font-serif font-semibold italic text-[#FFD0B8] drop-shadow-xs">
              NGHỈ DƯỠNG BÊN SÔNG HÀN.
              <svg
                aria-hidden
                viewBox="0 0 360 14"
                fill="none"
                className="mt-1 h-3 w-full max-w-[340px]"
                preserveAspectRatio="none"
              >
                <path
                  d="M2 10C95 2 245 2 358 9"
                  stroke="#EB5F28"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-5 max-w-xl font-sans text-base leading-relaxed text-white/95 sm:text-lg">
            Không gian lưu trú ấm cúng, sáng thoáng bên dòng sông Hàn với 8 phòng Standard, Deluxe
            và Family (sức chứa đến {totalHotelCapacity} khách).
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <a
              href="#explore-rooms"
              className="inline-flex items-center gap-2 rounded-[10px] bg-[#EB5F28] px-7 py-3.5 text-sm font-semibold tracking-wide text-white uppercase shadow-lg transition-colors hover:bg-[#d6501c]"
            >
              Khám phá phòng &amp; giá
              <ArrowRight aria-hidden className="size-4" />
            </a>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-white/90">
            <span className="inline-flex items-center gap-1.5 font-semibold text-white">
              <Star aria-hidden className="size-4 fill-[#EB5F28] text-[#EB5F28]" />
              4.8 đánh giá
            </span>
            <span aria-hidden className="text-white/50">
              ·
            </span>
            <span>8 phòng ({totalHotelCapacity} khách)</span>
            <span aria-hidden className="text-white/50">
              ·
            </span>
            <span>Từ 650.000 ₫ / đêm</span>
          </div>
        </div>

        {/* Right: Tuna Homestay-style crisp white booking card with group auto-split */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleQuickBook}
            className="mx-auto w-full max-w-[440px] rounded-[12px] bg-white p-6 text-[#102A5C] shadow-2xl sm:p-7"
          >
            <p className="text-xs font-semibold tracking-[0.2em] text-[#EB5F28] uppercase">
              Đặt phòng trực tiếp
            </p>
            <h2 className="mt-1 font-serif text-2xl font-bold text-[#102A5C] uppercase">
              Đặt phòng ngay
            </h2>

            <div className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3.5 text-[#EB5F28]" />
                    Nhận phòng
                  </span>
                  <input
                    type="date"
                    required
                    min={getOffsetDateIso(0)}
                    value={checkIn}
                    onChange={(e) => setCheckIn(e.target.value)}
                    className="mt-1.5 w-full rounded-[8px] border border-[#D5E0F2] bg-[#F3F7FD] px-3 py-2 text-sm font-medium text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                  />
                </label>

                <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="size-3.5 text-[#EB5F28]" />
                    Trả phòng
                  </span>
                  <input
                    type="date"
                    required
                    min={checkIn}
                    value={checkOut}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="mt-1.5 w-full rounded-[8px] border border-[#D5E0F2] bg-[#F3F7FD] px-3 py-2 text-sm font-medium text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
                  <span className="inline-flex items-center gap-1">
                    <Users className="size-3.5 text-[#EB5F28]" />
                    Số khách
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={guests}
                    onChange={(e) => setGuests(Math.max(1, Number(e.target.value) || 1))}
                    className="mt-1.5 w-full rounded-[8px] border border-[#D5E0F2] bg-[#F3F7FD] px-3 py-2 text-sm font-medium text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                  />
                </label>

                <div className="flex flex-col justify-center rounded-[8px] bg-[#F7FAFF] px-3 py-2 ring-1 ring-[#DCE6F5]">
                  <span className="text-[11px] font-medium text-[#526588]">
                    {exceedsHotelCapacity ? 'Vượt sức chứa' : `Cọc 50% (${nights} đêm)`}
                  </span>
                  <span className="font-serif text-lg font-bold text-[#EB5F28] tabular-nums">
                    {exceedsHotelCapacity ? `Tối đa ${totalHotelCapacity} khách` : formatVnd(estDeposit)}
                  </span>
                </div>
              </div>

              {/* Case 1: Single room (1-4 guests) */}
              {!isGroupBooking ? (
                <>
                  <label className="block text-xs font-semibold tracking-wide text-[#475A7B] uppercase">
                    Chọn phòng phù hợp ({eligibleSingleRooms.length || 8} phòng)
                    <select
                      value={selectedRoom?.id ?? selectedRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                      className="mt-1.5 w-full rounded-[8px] border border-[#D5E0F2] bg-[#F3F7FD] px-3 py-2.5 font-sans text-sm font-medium text-[#102A5C] focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                    >
                      {(eligibleSingleRooms.length > 0 ? eligibleSingleRooms : rooms).map((r) => (
                        <option key={r.id} value={r.id}>
                          Phòng {r.number} ({TYPE_LABEL[r.type] ?? r.type} · {r.capacity} khách) —{' '}
                          {formatVnd(r.pricePerNight)}/đêm
                        </option>
                      ))}
                    </select>
                  </label>

                  <button
                    type="submit"
                    className="mt-1 flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[#EB5F28] px-6 py-3.5 text-sm font-semibold tracking-wide text-white uppercase shadow-md transition-colors hover:bg-[#d6501c]"
                  >
                    Đặt phòng ngay
                    <ArrowRight className="size-4" />
                  </button>
                </>
              ) : exceedsHotelCapacity ? (
                /* Case 3: > 22 guests */
                <div className="space-y-3">
                  <div className="flex items-start gap-2.5 rounded-[10px] border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
                    <Info className="mt-0.5 size-4 shrink-0 text-amber-600" />
                    <p className="leading-relaxed">
                      Khách sạn hiện có tối đa <strong>{rooms.length || 8} phòng</strong> (tổng{' '}
                      <strong>{totalHotelCapacity} khách</strong>). Vui lòng liên hệ Zalo để lễ tân
                      hỗ trợ sắp xếp cho đoàn {guests} khách.
                    </p>
                  </div>
                  <a
                    href="https://zalo.me/0978399177"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#0068FF] px-5 py-3 text-sm font-semibold tracking-wide text-white uppercase shadow-sm transition-colors hover:bg-[#0055d4]"
                  >
                    Liên hệ Zalo 0978399177
                  </a>
                </div>
              ) : (
                /* Case 2: Group booking (5-22 guests) -> Auto room split suggestion */
                <div className="space-y-3">
                  <div className="rounded-[10px] border border-[#EB5F28]/30 bg-[#FDECE4]/60 p-3.5 text-xs text-[#102A5C]">
                    <p className="font-semibold text-[#B84214] uppercase">
                      Gợi ý chia phòng cho đoàn {guests} khách ({groupSuggestion?.length ?? 0} phòng)
                    </p>
                    <ul className="mt-2 space-y-1">
                      {groupSuggestion?.map((r) => (
                        <li key={r.id} className="flex items-center justify-between gap-2">
                          <span>
                            • Phòng <strong>{r.number}</strong> ({TYPE_LABEL[r.type] ?? r.type} ·{' '}
                            {r.capacity} khách)
                          </span>
                          <span className="font-semibold tabular-nums">
                            {formatVnd(r.pricePerNight)}/đêm
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-2 flex items-center justify-between border-t border-[#EB5F28]/20 pt-2 font-semibold">
                      <span>Tổng {nights} đêm:</span>
                      <span className="text-[#EB5F28] tabular-nums">{formatVnd(estTotal)}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <a
                      href="https://zalo.me/0978399177"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center gap-1.5 rounded-[10px] bg-[#0068FF] px-4 py-3 text-xs font-semibold tracking-wide text-white uppercase shadow-sm transition-colors hover:bg-[#0055d4]"
                    >
                      Zalo đặt đoàn
                    </a>
                    <a
                      href="#explore-rooms"
                      className="flex items-center justify-center gap-1.5 rounded-[10px] bg-[#102A5C] px-4 py-3 text-xs font-semibold tracking-wide text-white uppercase transition-colors hover:bg-[#EB5F28]"
                    >
                      Xem từng phòng
                    </a>
                  </div>
                </div>
              )}

              <p className="text-center font-serif text-xs italic text-[#EB5F28]">
                Đặt trực tiếp với khách sạn · Cọc 50% giữ phòng an toàn.
              </p>
            </div>
          </form>
        </div>
      </div>
    </section>
  )
}
