import { Eye, Phone, Trash2 } from 'lucide-react'
import { BookingStatusBadge } from '@/components/hotel/status-badges'
import { BOOKING_ACTIONS, type BookingAction } from '@/components/hotel/bookings/booking-status-dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatVND } from '@/lib/hotel/format'
import { cn } from '@/lib/utils'
import type { Booking, Customer, Room } from '@/lib/hotel/types'

interface BookingTableProps {
  bookings: Booking[]
  customerById: Map<string, Customer>
  roomById: Map<string, Room>
  canDelete: boolean
  selectedIds: Set<string>
  onToggleSelect: (bookingId: string) => void
  onToggleSelectAll: () => void
  onAction: (booking: Booking, action: BookingAction) => void
  onViewDetail: (booking: Booking) => void
  onDelete: (booking: Booking) => void
}

export function BookingTable({
  bookings,
  customerById,
  roomById,
  canDelete,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onAction,
  onViewDetail,
  onDelete,
}: BookingTableProps) {
  const deletableBookings = bookings.filter((b) => b.status !== 'checked_in')
  const allDeletableSelected =
    deletableBookings.length > 0 && deletableBookings.every((b) => selectedIds.has(b.id))

  return (
    <Table>
      <TableHeader>
        <TableRow>
          {canDelete && (
            <TableHead className="w-10">
              <Checkbox
                checked={allDeletableSelected}
                onCheckedChange={() => onToggleSelectAll()}
                aria-label="Chọn tất cả đặt phòng"
              />
            </TableHead>
          )}
          <TableHead>Mã đặt phòng</TableHead>
          <TableHead>Khách hàng</TableHead>
          <TableHead>Phòng</TableHead>
          <TableHead>Nhận phòng</TableHead>
          <TableHead>Trả phòng</TableHead>
          <TableHead className="text-right">Tổng / Cọc 50%</TableHead>
          <TableHead>Trạng thái / Báo chuyển</TableHead>
          <TableHead className="text-right">Thao tác</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {bookings.map((booking) => {
          const actions = BOOKING_ACTIONS[booking.status] ?? []
          const customer = customerById.get(booking.customerId)
          const isCheckedIn = booking.status === 'checked_in'
          return (
            <TableRow key={booking.id} data-state={selectedIds.has(booking.id) ? 'selected' : undefined}>
              {canDelete && (
                <TableCell>
                  <Checkbox
                    checked={selectedIds.has(booking.id)}
                    disabled={isCheckedIn}
                    onCheckedChange={() => onToggleSelect(booking.id)}
                    aria-label={`Chọn đặt phòng ${booking.code}`}
                  />
                </TableCell>
              )}
              <TableCell className="font-medium">{booking.code}</TableCell>
              <TableCell>
                <div className="font-medium">{customer?.name ?? '—'}</div>
                {customer?.phone && (
                  <a
                    href={`tel:${customer.phone}`}
                    className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#EB5F28] tabular-nums hover:underline"
                  >
                    <Phone className="size-3" aria-hidden />
                    {customer.phone}
                  </a>
                )}
              </TableCell>
              <TableCell>{roomById.get(booking.roomId)?.number ?? '—'}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(booking.checkIn)}</TableCell>
              <TableCell className="whitespace-nowrap">{formatDate(booking.checkOut)}</TableCell>
              <TableCell className="text-right tabular-nums">
                <div className="font-medium">{formatVND(booking.totalPrice)}</div>
                <div className="text-xs text-muted-foreground">
                  Cọc: {formatVND(booking.depositAmount ?? Math.floor(booking.totalPrice / 2))}
                </div>
              </TableCell>
              <TableCell>
                <BookingStatusBadge status={booking.status} />
                {booking.depositReportedAt && (
                  <p className="mt-1 text-[11px] text-[#B84214] tabular-nums">
                    Báo CK: {booking.depositReportedAt.replace('T', ' ')}
                  </p>
                )}
              </TableCell>
              <TableCell>
                <div className="flex justify-end gap-1.5">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => onViewDetail(booking)}
                    title="Xem chi tiết, thanh toán & lịch sử"
                  >
                    <Eye className="size-4" />
                    Chi tiết
                  </Button>
                  {actions.map((action) => (
                    <Button
                      key={action.id}
                      size="sm"
                      variant={action.destructive ? 'outline' : 'default'}
                      className={cn(action.destructive && 'text-destructive hover:text-destructive')}
                      onClick={() => onAction(booking, action)}
                    >
                      <action.icon />
                      {action.label}
                    </Button>
                  ))}
                  {canDelete && !isCheckedIn && (
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      title={`Xóa đặt phòng ${booking.code}`}
                      aria-label={`Xóa đặt phòng ${booking.code}`}
                      onClick={() => onDelete(booking)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  )}
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
