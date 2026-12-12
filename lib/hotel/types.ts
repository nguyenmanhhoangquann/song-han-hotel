export type RoomType = 'standard' | 'superior' | 'deluxe' | 'suite' | 'family'
export type RoomStatus = 'available' | 'occupied' | 'maintenance' | 'inactive'
export type BookingStatus = 'pending' | 'deposit_reported' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled' | 'expired'
export type StaffRole = 'admin' | 'staff' | 'customer'
export type PaymentMethod = 'bank_transfer' | 'cash' | 'card_pos'

export interface Room {
  id: string
  number: string
  floor: number
  type: RoomType
  capacity: number
  pricePerNight: number
  amenities?: string[]
  description?: string
  imageUrl?: string
  galleryUrls?: string[]
  status: RoomStatus
}

export interface SiteSettings {
  heroImageUrl: string
  updatedAt: string | null
}

export interface Customer {
  id: string
  name: string
  phone: string
  idNumber: string
  email: string
}

export interface Booking {
  id: string
  code: string
  customerId: string
  roomId: string
  guests?: number
  checkIn: string
  checkOut: string
  pricePerNight: number
  totalPrice: number
  depositAmount?: number
  paidAmount?: number
  remainingAmount?: number
  status: BookingStatus
  holdExpiresAt?: string | null
  depositReportedAt?: string | null
  notes?: string
  createdAt: string
}

export interface BookingPayment {
  id: string
  bookingId: string
  paymentType: 'deposit' | 'balance' | 'refund'
  amount: number
  method: PaymentMethod
  referenceCode: string
  confirmedBy: string | null
  confirmedByName: string | null
  paidAt: string | null
  note: string
}

export interface BookingStatusHistoryEntry {
  id: string
  bookingId: string
  fromStatus: string | null
  toStatus: string
  changedBy: string | null
  changedByName: string | null
  note: string
  changedAt: string | null
}

export interface BookingDetailResponse {
  booking: Booking
  customer: Customer | null
  room: Room | null
  payments: BookingPayment[]
  statusHistory: BookingStatusHistoryEntry[]
}

export interface StaffUser {
  id: string
  name: string
  username: string
  phone?: string
  email?: string
  role: StaffRole
  active: boolean
}

export interface DashboardRevenuePoint {
  date: string
  label: string
  revenue: number
}

export interface DashboardRecentBooking extends Booking {
  customerName?: string
  roomNumber?: string
}

export interface DashboardData {
  today: string
  rooms: {
    total: number
    available: number
    occupied: number
    maintenance: number
    inactive?: number
    occupancyRate: number
  }
  bookings: {
    total: number
    byStatus: Record<BookingStatus, number>
  }
  financials?: {
    totalBookingValue: number
    collectedAmount: number
    receivableAmount: number
  }
  monthlyRevenue: number
  revenueRange: {
    start: string
    end: string
    total: number
    points: DashboardRevenuePoint[]
  }
  recentBookings: DashboardRecentBooking[]
}

export interface PaymentSettings {
  configured: boolean
  bankName: string
  accountNumber: string
  accountName: string
  qrImageUrl: string
  updatedAt: string | null
}
