import type { Metadata } from 'next'
import { BookingsView } from '@/components/hotel/bookings/bookings-view'

export const metadata: Metadata = {
  title: 'Đặt phòng',
}

export default function BookingsPage() {
  return <BookingsView />
}
