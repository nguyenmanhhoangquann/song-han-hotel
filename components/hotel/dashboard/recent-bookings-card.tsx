import Link from 'next/link'
import { BookingStatusBadge } from '@/components/hotel/status-badges'
import { EmptyState } from '@/components/hotel/data-states'
import { buttonVariants } from '@/components/ui/button'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDate } from '@/lib/hotel/format'
import type { DashboardRecentBooking } from '@/lib/hotel/types'

export function RecentBookingsCard({ bookings }: { bookings: DashboardRecentBooking[] }) {
  return (
    <Card className="gap-0 py-0">
      <CardHeader className="border-b py-4">
        <CardTitle>Đặt phòng gần đây</CardTitle>
        <CardDescription>Sáu đặt phòng được tạo mới nhất</CardDescription>
        <CardAction>
          <Link href="/bookings" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Xem tất cả
          </Link>
        </CardAction>
      </CardHeader>
      <CardContent className="p-0">
        {bookings.length === 0 ? (
          <EmptyState title="Chưa có đặt phòng nào" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mã</TableHead>
                <TableHead>Khách hàng</TableHead>
                <TableHead>Phòng</TableHead>
                <TableHead>Nhận – trả</TableHead>
                <TableHead>Trạng thái</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-medium">{booking.code}</TableCell>
                  <TableCell>{booking.customerName ?? '—'}</TableCell>
                  <TableCell>{booking.roomNumber ?? '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
                  </TableCell>
                  <TableCell>
                    <BookingStatusBadge status={booking.status} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  )
}
