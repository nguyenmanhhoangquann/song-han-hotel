import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { BOOKING_STATUS_LABELS } from '@/lib/hotel/constants'
import type { BookingStatus } from '@/lib/hotel/types'

const STATUS_ORDER: BookingStatus[] = ['pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled']

export function BookingStatusCard({ total, counts }: { total: number; counts: Record<BookingStatus, number> }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Trạng thái đặt phòng</CardTitle>
        <CardDescription>Tổng {total} đặt phòng</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {STATUS_ORDER.map((status) => {
          const count = counts[status] ?? 0
          const percent = total > 0 ? Math.round((count / total) * 100) : 0
          return (
            <div key={status} className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-foreground">{BOOKING_STATUS_LABELS[status]}</span>
                <span className="font-medium tabular-nums">{count}</span>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}
