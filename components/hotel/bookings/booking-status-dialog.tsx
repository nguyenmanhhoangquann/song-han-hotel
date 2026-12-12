'use client'

import { useState } from 'react'
import { CalendarCheck, CalendarX, LogIn, LogOut, type LucideIcon } from 'lucide-react'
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
import { ApiError } from '@/lib/hotel/api'
import { formatDate } from '@/lib/hotel/format'
import type { Booking, BookingStatus } from '@/lib/hotel/types'

export interface BookingAction {
  id: 'confirm' | 'check_in' | 'check_out' | 'cancel'
  label: string
  icon: LucideIcon
  nextStatus: BookingStatus
  title: string
  consequence: string
  destructive?: boolean
}

const CANCEL_ACTION: BookingAction = {
  id: 'cancel',
  label: 'Hủy đặt phòng',
  icon: CalendarX,
  nextStatus: 'cancelled',
  title: 'Hủy đặt phòng này?',
  consequence: 'Đặt phòng sẽ bị hủy và phòng được giải phóng. Thao tác này không thể hoàn tác.',
  destructive: true,
}

const CONFIRM_DEPOSIT_ACTION: BookingAction = {
  id: 'confirm',
  label: 'Xác nhận đã nhận cọc',
  icon: CalendarCheck,
  nextStatus: 'confirmed',
  title: 'Xác nhận đã nhận tiền cọc 50%?',
  consequence:
    'Chỉ xác nhận sau khi đã đối chiếu tiền vào ứng dụng ngân hàng theo mã booking. Hệ thống sẽ ghi nhận khoản thu cọc và chuyển booking sang Đã xác nhận.',
}

export const BOOKING_ACTIONS: Partial<Record<BookingStatus, BookingAction[]>> = {
  pending: [CONFIRM_DEPOSIT_ACTION, CANCEL_ACTION],
  deposit_reported: [CONFIRM_DEPOSIT_ACTION, CANCEL_ACTION],
  confirmed: [
    {
      id: 'check_in',
      label: 'Check-in',
      icon: LogIn,
      nextStatus: 'checked_in',
      title: 'Check-in cho khách?',
      consequence: 'Phòng sẽ chuyển sang trạng thái Đang ở.',
    },
    CANCEL_ACTION,
  ],
  checked_in: [
    {
      id: 'check_out',
      label: 'Check-out',
      icon: LogOut,
      nextStatus: 'checked_out',
      title: 'Check-out & thu phần tiền còn lại?',
      consequence:
        'Đặt phòng sẽ hoàn tất, tự ghi nhận thu phần tiền còn lại (nếu có) và phòng chuyển sang trạng thái Trống.',
    },
  ],
}

interface BookingStatusDialogProps {
  booking: Booking
  action: BookingAction
  customerName: string
  roomNumber: string
  onConfirm: () => Promise<void>
  onClose: () => void
}

export function BookingStatusDialog({ booking, action, customerName, roomNumber, onConfirm, onClose }: BookingStatusDialogProps) {
  const ActionIcon = action.icon
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleConfirm() {
    setErrorMessage(null)
    setIsSubmitting(true)
    try {
      await onConfirm()
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Không thể cập nhật trạng thái đặt phòng.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AlertDialog defaultOpen onOpenChange={(open) => { if (!open && !isSubmitting) onClose() }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{action.title}</AlertDialogTitle>
          <AlertDialogDescription>{action.consequence}</AlertDialogDescription>
        </AlertDialogHeader>

        {errorMessage && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-lg bg-muted p-3 text-sm">
          <dt className="text-muted-foreground">Mã đặt phòng</dt>
          <dd className="font-medium">{booking.code}</dd>
          <dt className="text-muted-foreground">Khách hàng</dt>
          <dd>{customerName}</dd>
          <dt className="text-muted-foreground">Phòng</dt>
          <dd>{roomNumber}</dd>
          <dt className="text-muted-foreground">Thời gian</dt>
          <dd className="tabular-nums">
            {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)}
          </dd>
        </dl>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isSubmitting}>Quay lại</AlertDialogCancel>
          <AlertDialogAction variant={action.destructive ? 'destructive' : 'default'} onClick={() => void handleConfirm()} disabled={isSubmitting}>
            <ActionIcon />
            {isSubmitting ? 'Đang xử lý…' : action.label}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
