import type { BookingStatus, RoomStatus, RoomType, StaffRole } from '@/lib/hotel/types'

function getLocalTodayIso(): string {
  const now = new Date()
  const offsetMs = now.getTimezoneOffset() * 60 * 1000
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10)
}

export const TODAY = getLocalTodayIso()
export const HOTEL_NAME = 'Khách sạn Sông Hàn'

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  standard: 'Tiêu chuẩn',
  superior: 'Superior',
  deluxe: 'Deluxe',
  suite: 'Suite',
  family: 'Gia đình',
}

export const ROOM_TYPE_CAPACITY: Record<RoomType, number> = {
  standard: 2,
  superior: 2,
  deluxe: 2,
  suite: 3,
  family: 4,
}

export const ROOM_STATUS_LABELS: Record<RoomStatus, string> = {
  available: 'Trống',
  occupied: 'Đang ở',
  maintenance: 'Bảo trì',
  inactive: 'Ngừng kinh doanh',
}

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending: 'Chờ đặt cọc',
  deposit_reported: 'Chờ kiểm tra cọc',
  confirmed: 'Đã xác nhận',
  checked_in: 'Đang lưu trú',
  checked_out: 'Đã trả phòng',
  cancelled: 'Đã hủy',
  expired: 'Hết hạn',
}

export const ROLE_LABELS: Record<StaffRole, string> = {
  admin: 'Quản trị viên',
  staff: 'Lễ tân',
  customer: 'Khách hàng',
}

export const BLOCKING_BOOKING_STATUSES: BookingStatus[] = ['deposit_reported', 'confirmed', 'checked_in']

export function toOptions<T extends string>(labels: Record<T, string>): { value: T; label: string }[] {
  return (Object.keys(labels) as T[]).map((value) => ({ value, label: labels[value] }))
}

export const ROOM_TYPE_OPTIONS = toOptions(ROOM_TYPE_LABELS)
export const ROOM_STATUS_OPTIONS = toOptions(ROOM_STATUS_LABELS)
export const BOOKING_STATUS_OPTIONS = toOptions(BOOKING_STATUS_LABELS)
export const ROLE_OPTIONS = toOptions(ROLE_LABELS)
