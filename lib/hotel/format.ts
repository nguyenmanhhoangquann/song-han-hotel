const DAY_MS = 24 * 60 * 60 * 1000
const vndFormatter = new Intl.NumberFormat('vi-VN')

export function formatVND(amount: number): string {
  return `${vndFormatter.format(amount)} ₫`
}

/** Formats an ISO calendar date (YYYY-MM-DD) as DD/MM/YYYY without timezone shifts. */
export function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-')
  return `${day}/${month}/${year}`
}

export function formatShortDate(iso: string): string {
  const [, month, day] = iso.split('-')
  return `${day}/${month}`
}

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function countNights(checkIn: string, checkOut: string): number {
  return Math.round((Date.parse(`${checkOut}T00:00:00Z`) - Date.parse(`${checkIn}T00:00:00Z`)) / DAY_MS)
}
