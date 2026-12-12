'use client'

import { useEffect, useState } from 'react'
import { AlertCircle, Banknote, CheckCircle2, Clock, LoaderCircle } from 'lucide-react'
import { BookingStatusBadge } from '@/components/hotel/status-badges'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ApiError, apiRequest } from '@/lib/hotel/api'
import { BOOKING_STATUS_LABELS } from '@/lib/hotel/constants'
import { formatDate, formatVND } from '@/lib/hotel/format'
import type { BookingDetailResponse, BookingStatus, PaymentMethod } from '@/lib/hotel/types'

const METHOD_LABELS: Record<PaymentMethod, string> = {
  bank_transfer: 'Chuyển khoản',
  cash: 'Tiền mặt',
  card_pos: 'Thẻ POS',
}

interface BookingDetailDialogProps {
  bookingId: string
  onClose: () => void
  onRecordPayment: (bookingId: string, payload?: { method?: PaymentMethod }) => Promise<unknown>
  onConfirmDeposit: (bookingId: string, payload?: { method?: PaymentMethod }) => Promise<unknown>
}

export function BookingDetailDialog({
  bookingId,
  onClose,
  onRecordPayment,
  onConfirmDeposit,
}: BookingDetailDialogProps) {
  const [detail, setDetail] = useState<BookingDetailResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isBusy, setIsBusy] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function loadDetail() {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const data = await apiRequest<BookingDetailResponse>(`/api/bookings/${bookingId}`)
      setDetail(data)
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Không thể tải chi tiết đặt phòng.')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadDetail()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bookingId])

  async function handleConfirmDeposit() {
    setIsBusy(true)
    setErrorMessage(null)
    try {
      await onConfirmDeposit(bookingId, { method: 'bank_transfer' })
      await loadDetail()
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Không thể xác nhận tiền cọc.')
    } finally {
      setIsBusy(false)
    }
  }

  async function handlePayRemaining() {
    setIsBusy(true)
    setErrorMessage(null)
    try {
      await onRecordPayment(bookingId, { method: 'cash' })
      await loadDetail()
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Không thể ghi nhận thanh toán.')
    } finally {
      setIsBusy(false)
    }
  }

  const booking = detail?.booking
  const remaining = booking ? Math.max(0, booking.totalPrice - (booking.paidAmount ?? 0)) : 0
  const canPayRemaining =
    booking &&
    remaining > 0 &&
    booking.status !== 'cancelled' &&
    booking.status !== 'expired' &&
    booking.status !== 'pending' &&
    booking.status !== 'deposit_reported'

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isBusy) onClose() }}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="font-serif">
            Chi tiết đặt phòng {booking ? booking.code : ''}
          </DialogTitle>
          <DialogDescription>
            Thông tin tiền cọc 50%, lịch sử giao dịch và lịch sử thay đổi trạng thái.
          </DialogDescription>
        </DialogHeader>

        {errorMessage && (
          <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" />
            Đang tải chi tiết…
          </div>
        ) : detail && booking ? (
          <div className="space-y-5 text-sm">
            <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted p-3.5">
              <div>
                <p className="text-xs text-muted-foreground">Khách hàng</p>
                <p className="font-medium">{detail.customer?.name ?? '—'}</p>
                <p className="text-xs text-muted-foreground">{detail.customer?.phone ?? ''}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Phòng &amp; Trạng thái</p>
                <div className="mt-0.5 flex items-center gap-2">
                  <span className="font-medium">Phòng {detail.room?.number ?? '—'}</span>
                  <BookingStatusBadge status={booking.status} />
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {formatDate(booking.checkIn)} – {formatDate(booking.checkOut)} ({booking.guests ?? 1} khách)
                </p>
              </div>
            </div>

            {/* Payment summary */}
            <div className="rounded-lg border p-3.5">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <p className="text-xs text-muted-foreground">Tổng tiền</p>
                  <p className="font-semibold tabular-nums">{formatVND(booking.totalPrice)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Đã thanh toán</p>
                  <p className="font-semibold text-emerald-700 tabular-nums">{formatVND(booking.paidAmount ?? 0)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Còn lại</p>
                  <p className="font-semibold text-amber-700 tabular-nums">{formatVND(remaining)}</p>
                </div>
              </div>

              {(booking.status === 'pending' || booking.status === 'deposit_reported') && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                  <div className="text-xs text-muted-foreground">
                    <span>
                      Tiền cọc 50%: <strong>{formatVND(booking.depositAmount ?? Math.floor(booking.totalPrice / 2))}</strong>
                    </span>
                    {booking.depositReportedAt && (
                      <p className="mt-0.5 text-[#B84214]">
                        Khách báo chuyển lúc: <strong>{booking.depositReportedAt.replace('T', ' ')}</strong>
                      </p>
                    )}
                  </div>
                  <Button size="sm" disabled={isBusy} onClick={() => void handleConfirmDeposit()}>
                    {isBusy ? <LoaderCircle className="animate-spin" /> : <CheckCircle2 />}
                    Xác nhận đã nhận cọc
                  </Button>
                </div>
              )}

              {canPayRemaining && (
                <div className="mt-3 flex items-center justify-end border-t pt-3">
                  <Button size="sm" disabled={isBusy} onClick={() => void handlePayRemaining()}>
                    {isBusy ? <LoaderCircle className="animate-spin" /> : <Banknote />}
                    Ghi nhận thu phần còn lại ({formatVND(remaining)})
                  </Button>
                </div>
              )}
            </div>

            {/* Payments list */}
            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Lịch sử thanh toán ({detail.payments.length})
              </h4>
              {detail.payments.length === 0 ? (
                <p className="text-xs text-muted-foreground">Chưa có giao dịch thanh toán nào.</p>
              ) : (
                <ul className="space-y-1.5">
                  {detail.payments.map((p) => (
                    <li key={p.id} className="flex items-center justify-between rounded-md border px-3 py-2 text-xs">
                      <div>
                        <span className="font-medium">
                          {p.paymentType === 'deposit' ? 'Tiền cọc' : 'Thanh toán còn lại'} ({METHOD_LABELS[p.method] ?? p.method})
                        </span>
                        <p className="text-muted-foreground">
                          {p.confirmedByName ? `NV: ${p.confirmedByName}` : 'Hệ thống'} · {p.paidAt?.replace('T', ' ') ?? ''}
                        </p>
                      </div>
                      <span className="font-semibold text-emerald-700 tabular-nums">{formatVND(p.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Status history */}
            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wider text-muted-foreground uppercase">
                Lịch sử trạng thái ({detail.statusHistory.length})
              </h4>
              <ul className="space-y-1.5">
                {detail.statusHistory.map((h) => (
                  <li key={h.id} className="flex items-start gap-2 rounded-md bg-muted/60 px-3 py-2 text-xs">
                    <Clock className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">
                        {h.fromStatus ? `${BOOKING_STATUS_LABELS[h.fromStatus as BookingStatus] ?? h.fromStatus} → ` : ''}
                        {BOOKING_STATUS_LABELS[h.toStatus as BookingStatus] ?? h.toStatus}
                      </p>
                      {h.note && <p className="text-muted-foreground">{h.note}</p>}
                      <p className="text-[11px] text-muted-foreground">
                        {h.changedByName ?? 'Hệ thống / Khách'} · {h.changedAt?.replace('T', ' ') ?? ''}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
