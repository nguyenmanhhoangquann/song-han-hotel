import { TODAY } from '@/lib/hotel/constants'
import { addDays, formatShortDate } from '@/lib/hotel/format'
import type { Booking, BookingStatus } from '@/lib/hotel/types'

export type RevenueRange = '7d' | '30d' | 'month'

const [currentYear, currentMonth] = TODAY.split('-')

export const REVENUE_RANGE_OPTIONS: { value: RevenueRange; label: string }[] = [
  { value: '7d', label: '7 ngày gần nhất' },
  { value: '30d', label: '30 ngày gần nhất' },
  { value: 'month', label: `Tháng ${Number(currentMonth)}/${currentYear}` },
]

export function getRevenueRange(range: RevenueRange): { start: string; end: string } {
  if (range === 'month') {
    const monthStart = `${currentYear}-${currentMonth}-01`
    const nextMonthStart = new Date(Date.UTC(Number(currentYear), Number(currentMonth), 1)).toISOString().slice(0, 10)
    return { start: monthStart, end: addDays(nextMonthStart, -1) }
  }
  const days = range === '7d' ? 7 : 30
  return { start: addDays(TODAY, 1 - days), end: TODAY }
}

export interface RevenuePoint {
  date: string
  label: string
  revenue: number
}

/** Each night a non-cancelled booking covers contributes its nightly rate to that day. */
export function getDailyRevenue(bookings: Booking[], start: string, end: string): RevenuePoint[] {
  const points: RevenuePoint[] = []
  for (let date = start; date <= end; date = addDays(date, 1)) {
    const revenue = bookings.reduce((sum, booking) => {
      const coversNight = booking.status !== 'cancelled' && booking.checkIn <= date && date < booking.checkOut
      return coversNight ? sum + booking.pricePerNight : sum
    }, 0)
    points.push({ date, label: formatShortDate(date), revenue })
  }
  return points
}

export function sumRevenue(points: RevenuePoint[]): number {
  return points.reduce((total, point) => total + point.revenue, 0)
}

export function countBookingsByStatus(bookings: Booking[]): Record<BookingStatus, number> {
  const counts: Record<BookingStatus, number> = {
    pending: 0,
    deposit_reported: 0,
    confirmed: 0,
    checked_in: 0,
    checked_out: 0,
    cancelled: 0,
    expired: 0,
  }
  for (const booking of bookings) {
    if (booking.status in counts) {
      counts[booking.status] += 1
    }
  }
  return counts
}
