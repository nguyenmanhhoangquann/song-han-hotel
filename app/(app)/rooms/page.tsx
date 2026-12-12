import type { Metadata } from 'next'
import { RoomsView } from '@/components/hotel/rooms/rooms-view'

export const metadata: Metadata = {
  title: 'Phòng',
}

export default function RoomsPage() {
  return <RoomsView />
}
