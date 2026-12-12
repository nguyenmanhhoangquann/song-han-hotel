'use client'

import { useState } from 'react'
import { Banknote, BedDouble, CalendarClock, CircleDollarSign, KeyRound, QrCode, Wallet } from 'lucide-react'
import { AccessDenied } from '@/components/hotel/access-denied'
import { BookingStatusCard } from '@/components/hotel/dashboard/booking-status-card'
import { KpiCard } from '@/components/hotel/dashboard/kpi-card'
import { PaymentSettingsDialog } from '@/components/hotel/dashboard/payment-settings-dialog'
import { RecentBookingsCard } from '@/components/hotel/dashboard/recent-bookings-card'
import { RevenueChartCard } from '@/components/hotel/dashboard/revenue-chart-card'
import { ErrorState } from '@/components/hotel/data-states'
import { PageHeader } from '@/components/hotel/page-header'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { type RevenueRange } from '@/lib/hotel/analytics'
import { useAuth } from '@/lib/hotel/auth'
import { TODAY } from '@/lib/hotel/constants'
import { formatDate, formatVND } from '@/lib/hotel/format'
import { hasPermission } from '@/lib/hotel/permissions'
import { useDashboardData } from '@/lib/hotel/store'

export function DashboardView() {
  const { user } = useAuth()
  const [revenueRange, setRevenueRange] = useState<RevenueRange>('7d')
  const [isPaymentSettingsOpen, setIsPaymentSettingsOpen] = useState(false)
  const { dashboard, error, retry } = useDashboardData(revenueRange)

  const header = (
    <PageHeader
      title="Tổng quan"
      description={`Tình hình phòng, đặt cọc và doanh thu ngày ${formatDate(dashboard?.today ?? TODAY)}`}
      actions={
        user && hasPermission(user.role, 'dashboard:view') ? (
          <Button onClick={() => setIsPaymentSettingsOpen(true)}>
            <QrCode />
            Cấu hình QR thanh toán
          </Button>
        ) : undefined
      }
    />
  )

  if (!user || !hasPermission(user.role, 'dashboard:view')) {
    return (
      <div className="space-y-6">
        {header}
        <AccessDenied />
      </div>
    )
  }

  if (error) {
    return (
      <div className="space-y-6">
        {header}
        <Card>
          <ErrorState onRetry={retry} />
        </Card>
      </div>
    )
  }

  if (!dashboard) {
    return (
      <div className="space-y-6">
        {header}
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-80 rounded-xl" />
      </div>
    )
  }

  const financials = dashboard.financials ?? {
    totalBookingValue: dashboard.monthlyRevenue,
    collectedAmount: 0,
    receivableAmount: 0,
  }

  return (
    <div className="space-y-6">
      {header}

      {/* Financial distinction: total booking value vs confirmed collected vs remaining receivable */}
      <div className="grid gap-4 md:grid-cols-3">
        <KpiCard
          label="Tổng giá trị booking"
          value={formatVND(financials.totalBookingValue)}
          hint="Không tính đơn đã hủy / hết hạn"
          icon={Wallet}
        />
        <KpiCard
          label="Tiền đã thu (đã xác nhận)"
          value={formatVND(financials.collectedAmount)}
          hint="Chỉ cộng sau khi nhân viên xác nhận giao dịch"
          icon={Banknote}
        />
        <KpiCard
          label="Tiền còn phải thu"
          value={formatVND(financials.receivableAmount)}
          hint="Tổng giá trị booking trừ tiền đã thu"
          icon={CircleDollarSign}
        />
      </div>

      {/* Room & pending deposit operations */}
      <div className="grid gap-4 md:grid-cols-3">
        <KpiCard
          label="Tổng số phòng hoạt động"
          value={String(dashboard.rooms.total)}
          hint={`${dashboard.rooms.available} phòng trống · ${dashboard.rooms.maintenance} bảo trì`}
          icon={BedDouble}
        />
        <KpiCard
          label="Phòng đang có khách"
          value={String(dashboard.rooms.occupied)}
          hint={`Tỷ lệ lấp đầy ${dashboard.rooms.occupancyRate}%`}
          icon={KeyRound}
        />
        <KpiCard
          label="Đơn chờ đặt cọc"
          value={String(dashboard.bookings.byStatus.pending)}
          hint="Cần đối chiếu chuyển khoản & xác nhận"
          icon={CalendarClock}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <RevenueChartCard
          points={dashboard.revenueRange.points}
          total={dashboard.revenueRange.total}
          range={revenueRange}
          onRangeChange={setRevenueRange}
        />
        <BookingStatusCard total={dashboard.bookings.total} counts={dashboard.bookings.byStatus} />
      </div>

      <RecentBookingsCard bookings={dashboard.recentBookings} />

      {isPaymentSettingsOpen && (
        <PaymentSettingsDialog onClose={() => setIsPaymentSettingsOpen(false)} />
      )}
    </div>
  )
}
