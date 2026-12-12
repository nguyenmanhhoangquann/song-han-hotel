'use client'

import { Pencil } from 'lucide-react'
import { BookingStatusBadge } from '@/components/hotel/status-badges'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate, formatVND } from '@/lib/hotel/format'
import type { Booking, Customer, Room } from '@/lib/hotel/types'

interface CustomerDetailDialogProps {
  customer: Customer
  bookings: Booking[]
  roomById: Map<string, Room>
  onEdit: () => void
  onClose: () => void
}

export function CustomerDetailDialog({ customer, bookings, roomById, onEdit, onClose }: CustomerDetailDialogProps) {
  const history = [...bookings].sort((a, b) => b.checkIn.localeCompare(a.checkIn))
  const totalSpent = history
    .filter((booking) => booking.status === 'checked_out')
    .reduce((sum, booking) => sum + booking.totalPrice, 0)

  return (
    <Dialog defaultOpen onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{customer.name}</DialogTitle>
          <DialogDescription>Hồ sơ khách hàng và lịch sử lưu trú</DialogDescription>
        </DialogHeader>

        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Số điện thoại</dt>
            <dd className="font-medium tabular-nums">{customer.phone}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">CCCD / Hộ chiếu</dt>
            <dd className="font-medium tabular-nums">{customer.idNumber}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Email</dt>
            <dd className="font-medium break-all">{customer.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Đã chi tiêu (đã trả phòng)</dt>
            <dd className="font-medium tabular-nums">{formatVND(totalSpent)}</dd>
          </div>
        </dl>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-foreground">Lịch sử đặt phòng ({history.length})</h3>
          {history.length === 0 ? (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
              Khách hàng chưa có lượt đặt phòng nào.
            </p>
          ) : (
            <div className="max-h-72 overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mã</TableHead>
                    <TableHead>Phòng</TableHead>
                    <TableHead>Nhận – trả</TableHead>
                    <TableHead className="text-right">Tổng tiền</TableHead>
                    <TableHead>Trạng thái</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {history.map((booking) => (
                    <TableRow key={booking.id}>
                      <TableCell className="font-medium">{booking.code}</TableCell>
                      <TableCell>{roomById.get(booking.roomId)?.number ?? '—'}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">{formatVND(booking.totalPrice)}</TableCell>
                      <TableCell>
                        <BookingStatusBadge status={booking.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onEdit}>
            <Pencil />
            Sửa thông tin
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
