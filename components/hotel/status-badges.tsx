import { Badge } from '@/components/ui/badge'
import { BOOKING_STATUS_LABELS, ROOM_STATUS_LABELS } from '@/lib/hotel/constants'
import { cn } from '@/lib/utils'
import type { BookingStatus, RoomStatus } from '@/lib/hotel/types'

const ROOM_STATUS_CLASSES: Record<RoomStatus, string> = {
  available: 'bg-accent text-accent-foreground',
  occupied: 'bg-foreground text-background',
  maintenance: 'bg-warning/15 text-warning',
  inactive: 'bg-muted text-muted-foreground',
}

const BOOKING_STATUS_CLASSES: Record<BookingStatus, string> = {
  pending: 'bg-warning/15 text-warning',
  deposit_reported: 'bg-[#FDECE4] text-[#B84214]',
  confirmed: 'bg-accent text-accent-foreground',
  checked_in: 'bg-primary text-primary-foreground',
  checked_out: 'bg-secondary text-secondary-foreground',
  cancelled: 'bg-destructive/10 text-destructive',
  expired: 'bg-muted text-muted-foreground',
}

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  return (
    <Badge variant="outline" className={cn('border-transparent font-medium', ROOM_STATUS_CLASSES[status])}>
      {ROOM_STATUS_LABELS[status]}
    </Badge>
  )
}

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge variant="outline" className={cn('border-transparent font-medium', BOOKING_STATUS_CLASSES[status])}>
      {BOOKING_STATUS_LABELS[status]}
    </Badge>
  )
}
