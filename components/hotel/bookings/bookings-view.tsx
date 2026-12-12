'use client'

import { CalendarDays, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { BookingCreateDialog } from '@/components/hotel/bookings/booking-create-dialog'
import { BookingDetailDialog } from '@/components/hotel/bookings/booking-detail-dialog'
import { BookingStatusDialog, type BookingAction } from '@/components/hotel/bookings/booking-status-dialog'
import { BookingTable } from '@/components/hotel/bookings/booking-table'
import { EmptyState, ErrorState, TableSkeleton } from '@/components/hotel/data-states'
import { PageHeader } from '@/components/hotel/page-header'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { countBookingsByStatus } from '@/lib/hotel/analytics'
import { useAuth } from '@/lib/hotel/auth'
import { BOOKING_STATUS_LABELS } from '@/lib/hotel/constants'
import { useHotelData, type BookingDraft } from '@/lib/hotel/store'
import type { Booking, BookingStatus } from '@/lib/hotel/types'

type StatusTab = BookingStatus | 'all'

const STATUS_TABS: StatusTab[] = ['all', 'pending', 'deposit_reported', 'confirmed', 'checked_in', 'checked_out', 'cancelled', 'expired']

interface PendingAction {
  booking: Booking
  action: BookingAction
}

export function BookingsView() {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const {
    bookings,
    customers,
    rooms,
    error,
    retry,
    createBooking,
    setBookingStatus,
    confirmDeposit,
    recordPayment,
    deleteBooking,
    bulkDeleteBookings,
  } = useHotelData()
  const [statusTab, setStatusTab] = useState<StatusTab>('all')
  const [query, setQuery] = useState('')
  const [checkInFrom, setCheckInFrom] = useState('')
  const [checkInTo, setCheckInTo] = useState('')
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null)
  const [detailBookingId, setDetailBookingId] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [deleteTarget, setDeleteTarget] = useState<{ mode: 'single'; booking: Booking } | { mode: 'bulk'; ids: string[] } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const allBookings = bookings ?? []
  const allCustomers = customers ?? []
  const allRooms = rooms ?? []
  const customerById = new Map(allCustomers.map((customer) => [customer.id, customer]))
  const roomById = new Map(allRooms.map((room) => [room.id, room]))
  const statusCounts = countBookingsByStatus(allBookings)

  const normalizedQuery = query.trim().toLowerCase()
  const visibleBookings = allBookings
    .filter((booking) => {
      const customerName = customerById.get(booking.customerId)?.name.toLowerCase() ?? ''
      const customerPhone = customerById.get(booking.customerId)?.phone ?? ''
      const roomNumber = roomById.get(booking.roomId)?.number ?? ''
      const matchesQuery =
        !normalizedQuery ||
        booking.code.toLowerCase().includes(normalizedQuery) ||
        customerName.includes(normalizedQuery) ||
        customerPhone.includes(normalizedQuery) ||
        roomNumber.includes(normalizedQuery)
      const matchesStatus = statusTab === 'all' || booking.status === statusTab
      const matchesFrom = !checkInFrom || booking.checkIn >= checkInFrom
      const matchesTo = !checkInTo || booking.checkIn <= checkInTo
      return matchesStatus && matchesQuery && matchesFrom && matchesTo
    })
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))

  const visibleDeletableIds = visibleBookings.filter((b) => b.status !== 'checked_in').map((b) => b.id)
  const hasActiveFilters = normalizedQuery !== '' || checkInFrom !== '' || checkInTo !== ''

  function resetFilters() {
    setQuery('')
    setCheckInFrom('')
    setCheckInTo('')
    setStatusTab('all')
  }

  function handleToggleSelect(bookingId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(bookingId)) next.delete(bookingId)
      else next.add(bookingId)
      return next
    })
  }

  function handleToggleSelectAll() {
    const allSelected = visibleDeletableIds.length > 0 && visibleDeletableIds.every((id) => selectedIds.has(id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        visibleDeletableIds.forEach((id) => next.delete(id))
      } else {
        visibleDeletableIds.forEach((id) => next.add(id))
      }
      return next
    })
  }

  async function handleCreate(draft: BookingDraft) {
    await createBooking(draft)
    setIsCreateOpen(false)
  }

  async function handleConfirmAction() {
    if (!pendingAction) return
    const { booking, action } = pendingAction
    if (action.id === 'confirm' && (booking.status === 'pending' || booking.status === 'deposit_reported')) {
      await confirmDeposit(booking.id, { method: 'bank_transfer' })
    } else if (action.id === 'check_out') {
      await setBookingStatus(booking, action.nextStatus, { payRemaining: true, paymentMethod: 'cash' })
    } else {
      await setBookingStatus(booking, action.nextStatus)
    }
    setPendingAction(null)
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      if (deleteTarget.mode === 'single') {
        await deleteBooking(deleteTarget.booking.id)
        setSelectedIds((prev) => {
          const next = new Set(prev)
          next.delete(deleteTarget.booking.id)
          return next
        })
      } else {
        const res = await bulkDeleteBookings(deleteTarget.ids)
        setSelectedIds((prev) => {
          const next = new Set(prev)
          res.deletedIds.forEach((id) => next.delete(id))
          return next
        })
      }
      setDeleteTarget(null)
    } finally {
      setIsDeleting(false)
    }
  }

  let content: React.ReactNode
  if (error) {
    content = <ErrorState onRetry={retry} />
  } else if (!bookings) {
    content = <TableSkeleton columns={8} />
  } else if (visibleBookings.length === 0) {
    content = (
      <EmptyState
        icon={CalendarDays}
        title="Không có đặt phòng phù hợp"
        description="Thử đổi trạng thái hoặc khoảng ngày nhận phòng."
        action={
          hasActiveFilters ? (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw />
              Xóa bộ lọc
            </Button>
          ) : undefined
        }
      />
    )
  } else {
    content = (
      <BookingTable
        bookings={visibleBookings}
        customerById={customerById}
        roomById={roomById}
        canDelete={isAdmin}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAll={handleToggleSelectAll}
        onAction={(booking, action) => setPendingAction({ booking, action })}
        onViewDetail={(booking) => setDetailBookingId(booking.id)}
        onDelete={(booking) => setDeleteTarget({ mode: 'single', booking })}
      />
    )
  }

  const pendingCustomer = pendingAction ? customerById.get(pendingAction.booking.customerId) : undefined
  const pendingRoom = pendingAction ? roomById.get(pendingAction.booking.roomId) : undefined
  const selectedCount = selectedIds.size

  return (
    <div className="space-y-4">
      <PageHeader
        title="Đặt phòng"
        description={bookings ? `${allBookings.length} đặt phòng trong hệ thống` : 'Đang tải dữ liệu đặt phòng'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && selectedCount > 0 && (
              <Button
                variant="destructive"
                onClick={() => setDeleteTarget({ mode: 'bulk', ids: Array.from(selectedIds) })}
              >
                <Trash2 />
                Xóa đã chọn ({selectedCount})
              </Button>
            )}
            <Button onClick={() => setIsCreateOpen(true)} disabled={!bookings || !customers || !rooms}>
              <Plus />
              Tạo đặt phòng
            </Button>
          </div>
        }
      />

      <Card className="gap-0 py-0">
        <div className="space-y-3 border-b p-4">
          <Tabs value={statusTab} onValueChange={(value) => setStatusTab(value as StatusTab)}>
            <TabsList className="h-auto max-w-full flex-wrap justify-start">
              {STATUS_TABS.map((tab) => {
                const count = tab === 'all' ? allBookings.length : statusCounts[tab]
                const label = tab === 'all' ? 'Tất cả' : BOOKING_STATUS_LABELS[tab]
                return (
                  <TabsTrigger key={tab} value={tab}>
                    {label}
                    <span className="tabular-nums text-muted-foreground">{count}</span>
                  </TabsTrigger>
                )
              })}
            </TabsList>
          </Tabs>

          <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
            <div className="relative md:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
              <Input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tìm mã, tên khách, SĐT hoặc phòng"
                aria-label="Tìm đặt phòng"
                className="pl-8"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                Nhận từ
                <Input type="date" value={checkInFrom} onChange={(event) => setCheckInFrom(event.target.value)} className="w-40" />
              </label>
              <label className="flex items-center gap-2 text-sm text-muted-foreground">
                đến
                <Input type="date" value={checkInTo} onChange={(event) => setCheckInTo(event.target.value)} className="w-40" />
              </label>
              {hasActiveFilters && (
                <Button variant="ghost" size="sm" onClick={resetFilters}>
                  <RotateCcw />
                  Xóa lọc
                </Button>
              )}
            </div>
          </div>
        </div>

        {content}
      </Card>

      {isCreateOpen && (
        <BookingCreateDialog
          customers={allCustomers}
          rooms={allRooms}
          bookings={allBookings}
          onCreate={handleCreate}
          onClose={() => setIsCreateOpen(false)}
        />
      )}

      {pendingAction && (
        <BookingStatusDialog
          booking={pendingAction.booking}
          action={pendingAction.action}
          customerName={pendingCustomer?.name ?? '—'}
          roomNumber={pendingRoom?.number ?? '—'}
          onConfirm={handleConfirmAction}
          onClose={() => setPendingAction(null)}
        />
      )}

      {detailBookingId && (
        <BookingDetailDialog
          bookingId={detailBookingId}
          onClose={() => setDetailBookingId(null)}
          onConfirmDeposit={confirmDeposit}
          onRecordPayment={recordPayment}
        />
      )}

      {deleteTarget && (
        <AlertDialog open onOpenChange={(open) => { if (!open && !isDeleting) setDeleteTarget(null) }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {deleteTarget.mode === 'single'
                  ? `Xóa đặt phòng ${deleteTarget.booking.code}?`
                  : `Xóa ${deleteTarget.ids.length} đặt phòng đã chọn?`}
              </AlertDialogTitle>
              <AlertDialogDescription>
                Thao tác này sẽ xóa vĩnh viễn đặt phòng cùng lịch sử trạng thái/thanh toán liên quan
                (các đơn đang lưu trú check-in sẽ được bảo vệ không xóa). Không thể hoàn tác.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
              >
                <Trash2 />
                {isDeleting ? 'Đang xóa…' : 'Xác nhận xóa'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
