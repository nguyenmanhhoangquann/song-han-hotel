'use client'

import { useRouter } from 'next/navigation'
import { AlertCircle, CheckCircle2, Info, LoaderCircle, QrCode, X } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { formatVnd, type ExploreRoom } from '@/lib/home/content'
import { API_BASE_URL, getAuthToken } from '@/lib/hotel/api'
import type { StaffUser } from '@/lib/hotel/types'

interface PublicBookingResponse {
  booking: {
    id: string
    code: string
    guests: number
    checkIn: string
    checkOut: string
    nights: number
    pricePerNight: number
    totalPrice: number
    depositAmount: number
    paidAmount: number
    remainingAmount: number
    status: string
    holdExpiresAt: string | null
  }
  paymentInfo: {
    configured: boolean
    bankName: string
    accountNumber: string
    accountName: string
    qrImageUrl: string
    depositAmount: number
    transferContent: string
    holdExpiresAt: string | null
    manualVerificationRequired: boolean
    message: string
    note: string
  }
}

function getOffsetDateIso(daysFromToday: number): string {
  const d = new Date()
  d.setDate(d.getDate() + daysFromToday)
  const offsetMs = d.getTimezoneOffset() * 60 * 1000
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 10)
}

interface GuestBookingDialogProps {
  room: ExploreRoom
  currentUser?: StaffUser | null
  initialCheckIn?: string
  initialCheckOut?: string
  initialGuests?: number
  onBooked?: () => void
  onClose: () => void
}

export function GuestBookingDialog({
  room,
  currentUser,
  initialCheckIn,
  initialCheckOut,
  initialGuests,
  onBooked,
  onClose,
}: GuestBookingDialogProps) {
  const router = useRouter()
  const [guestName, setGuestName] = useState(currentUser?.name ?? '')
  const [phone, setPhone] = useState(currentUser?.phone ?? '')
  const [email, setEmail] = useState(currentUser?.email ?? '')
  const [guests, setGuests] = useState(() => (initialGuests && initialGuests >= 1 ? initialGuests : 2))
  const [checkIn, setCheckIn] = useState(() => initialCheckIn || getOffsetDateIso(1))
  const [checkOut, setCheckOut] = useState(() => initialCheckOut || getOffsetDateIso(2))
  const [notes, setNotes] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isReportingTransfer, setIsReportingTransfer] = useState(false)
  const [transferReportedAt, setTransferReportedAt] = useState<string | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [result, setResult] = useState<PublicBookingResponse | null>(null)
  const requestIdRef = useRef<string>(
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`,
  )

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape' && !isSubmitting && !isReportingTransfer) onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isSubmitting, isReportingTransfer, onClose])

  async function handleReportTransfer() {
    if (!result) return
    setIsReportingTransfer(true)
    setReportError(null)
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/public/bookings/${encodeURIComponent(result.booking.code)}/report-transfer`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ phone }),
        },
      )
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        setReportError(payload.error || 'Không thể gửi thông báo chuyển khoản.')
        return
      }
      setTransferReportedAt(payload.booking?.depositReportedAt || 'vừa xong')
      onBooked?.()
    } catch {
      setReportError('Không kết nối được tới máy chủ backend Flask.')
    } finally {
      setIsReportingTransfer(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setErrorMessage(null)
    setIsSubmitting(true)

    const token = getAuthToken()
    if (!token) {
      router.push(`/register?room=${encodeURIComponent(room.id)}`)
      return
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/public/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': requestIdRef.current,
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          requestId: requestIdRef.current,
          guestName,
          phone,
          email,
          roomId: room.id,
          guests: Number(guests),
          checkIn,
          checkOut,
          notes,
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (response.status === 401) {
        router.push(`/register?room=${encodeURIComponent(room.id)}`)
        return
      }
      if (!response.ok) {
        setErrorMessage(payload.error || 'Không thể gửi yêu cầu đặt phòng. Vui lòng kiểm tra lại.')
        return
      }
      setResult(payload as PublicBookingResponse)
    } catch {
      setErrorMessage('Không kết nối được tới máy chủ backend Flask. Hãy kiểm tra backend đang chạy ở cổng 5000.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guest-booking-title"
      className="fixed inset-0 z-[80] flex justify-end bg-black/25 transition-opacity duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !isReportingTransfer) onClose()
      }}
    >
      <div className="flex h-dvh w-full max-w-[430px] transform-gpu flex-col border-l border-[#D5E0F2] bg-white text-[#102A5C] shadow-2xl animate-in slide-in-from-right duration-200 ease-out">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#DCE6F5] bg-[#F7FAFF] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#EB5F28] uppercase">
              Đặt phòng trực tuyến
            </p>
            <h3 id="guest-booking-title" className="mt-0.5 truncate font-serif text-xl font-bold text-[#102A5C]">
              {room.name}
            </h3>
            <p className="mt-0.5 text-xs text-[#526588]">
              Phòng {room.number} · {formatVnd(room.pricePerNight)} / đêm
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1.5 text-[#526588] transition-colors hover:bg-[#DCE6F5] hover:text-[#102A5C]"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">

        {result ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-[10px] border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-semibold">Đã tạo yêu cầu đặt phòng (Chờ đặt cọc)</p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  Mã đặt phòng: <strong className="font-mono text-sm">{result.booking.code}</strong> ·{' '}
                  {result.booking.nights} đêm ({result.booking.checkIn} → {result.booking.checkOut})
                </p>
              </div>
            </div>

            {/* Amount summary from server */}
            <dl className="space-y-1.5 rounded-[10px] border border-[#e6e0d5] bg-[#F3F7FD] p-4 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[#526588]">Tổng tiền phòng:</dt>
                <dd className="font-medium tabular-nums">{formatVnd(result.booking.totalPrice)}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="font-semibold text-[#102A5C]">Tiền cọc yêu cầu (50%):</dt>
                <dd className="text-base font-bold text-[#EB5F28] tabular-nums">
                  {formatVnd(result.booking.depositAmount)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#526588]">Số tiền còn lại (thanh toán sau):</dt>
                <dd className="font-medium tabular-nums">
                  {formatVnd(Math.max(0, result.booking.totalPrice - result.booking.depositAmount))}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-[#e0d9cc] pt-1.5 text-xs">
                <dt className="text-[#526588]">Nội dung chuyển khoản:</dt>
                <dd className="font-mono font-bold text-[#102A5C]">{result.paymentInfo.transferContent}</dd>
              </div>
              {result.paymentInfo.holdExpiresAt && (
                <div className="flex justify-between gap-2 text-xs text-[#b45309]">
                  <dt>Giữ phòng đến:</dt>
                  <dd className="font-semibold">{result.paymentInfo.holdExpiresAt.replace('T', ' ')}</dd>
                </div>
              )}
            </dl>

            {/* QR / Bank Transfer Section: strictly respects admin config, never fabricates QR */}
            {result.paymentInfo.configured ? (
              <div className="grid gap-4 rounded-[10px] border border-[#e6e0d5] bg-white p-4 sm:grid-cols-[150px_1fr] sm:items-center">
                {result.paymentInfo.qrImageUrl ? (
                  <div className="mx-auto flex flex-col items-center rounded-lg border border-[#DCE6F5] bg-[#F7FAFF] p-2">
                    <img
                      src={result.paymentInfo.qrImageUrl}
                      alt={`Ảnh QR chuyển khoản đặt cọc ${result.booking.code}`}
                      className="size-32 object-contain"
                    />
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#475A7B]">
                      <QrCode className="size-3 text-[#EB5F28]" />
                      QR đặt cọc 50%
                    </span>
                  </div>
                ) : (
                  <div className="mx-auto flex size-32 flex-col items-center justify-center rounded-lg border border-dashed border-[#d8d1c4] bg-[#F7FAFF] p-3 text-center text-xs text-[#526588]">
                    <QrCode className="mb-1 size-6 text-[#EB5F28]" />
                    Chưa cập nhật ảnh QR
                  </div>
                )}

                <div className="space-y-1 text-xs">
                  {result.paymentInfo.bankName && (
                    <p>
                      <span className="text-[#526588]">Ngân hàng:</span>{' '}
                      <strong>{result.paymentInfo.bankName}</strong>
                    </p>
                  )}
                  {result.paymentInfo.accountNumber && (
                    <p>
                      <span className="text-[#526588]">Số tài khoản:</span>{' '}
                      <strong className="font-mono">{result.paymentInfo.accountNumber}</strong>
                    </p>
                  )}
                  {result.paymentInfo.accountName && (
                    <p>
                      <span className="text-[#526588]">Chủ tài khoản:</span>{' '}
                      <strong>{result.paymentInfo.accountName}</strong>
                    </p>
                  )}
                  <p className="pt-1 text-[#102A5C]">
                    Nội dung CK: <strong className="font-mono">{result.paymentInfo.transferContent}</strong>
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-[10px] border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                <Info className="mt-0.5 size-5 shrink-0 text-amber-600" />
                <div>
                  <p className="font-semibold">{result.paymentInfo.message}</p>
                  <p className="mt-1 text-xs leading-relaxed text-amber-900">
                    Vui lòng lưu lại mã đặt phòng <strong className="font-mono">{result.booking.code}</strong> để lễ tân
                    đối soát khi bạn liên hệ thanh toán tiền cọc.
                  </p>
                </div>
              </div>
            )}

            <p className="rounded-lg bg-[#F7FAFF] px-3.5 py-2.5 text-xs leading-relaxed text-[#475A7B]">
              {result.paymentInfo.note}
            </p>

            {reportError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{reportError}</span>
              </div>
            )}

            {transferReportedAt ? (
              <div className="rounded-[10px] border border-[#EB5F28]/30 bg-[#FDECE4] p-3.5 text-xs text-[#102A5C]">
                <p className="font-semibold text-[#B84214]">
                  Đã ghi nhận: Khách báo đã chuyển khoản (Chờ kiểm tra)
                </p>
                <p className="mt-1 text-[#475A7B]">
                  Thời điểm báo: <strong>{transferReportedAt.replace('T', ' ')}</strong>. Đặt phòng
                  sẽ chuyển sang <strong>Đã xác nhận</strong> sau khi lễ tân đối chiếu tiền thực tế
                  trong tài khoản ngân hàng theo mã <strong className="font-mono">{result.booking.code}</strong>.
                </p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              {!transferReportedAt && (
                <button
                  type="button"
                  disabled={isReportingTransfer}
                  onClick={() => void handleReportTransfer()}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#EB5F28] px-5 py-2.5 text-sm font-semibold text-white uppercase transition-colors hover:bg-[#d6501c] disabled:opacity-60"
                >
                  {isReportingTransfer && <LoaderCircle className="size-4 animate-spin" />}
                  Tôi đã chuyển khoản
                </button>
              )}
              <a
                href="https://zalo.me/0978399177"
                target="_blank"
                rel="noopener noreferrer"
                title="Liên hệ Zalo 0978399177"
                aria-label="Liên hệ Zalo 0978399177"
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-[#0068FF] text-white shadow-xs transition-colors hover:bg-[#0055d4]"
              >
                <svg viewBox="0 0 48 48" className="size-6" fill="none" aria-hidden>
                  <path
                    d="M24 5C12.95 5 4 12.82 4 22.46c0 5.45 2.88 10.31 7.38 13.52-.23 2.52-1.18 5.2-2.29 6.72-.23.32.04.76.43.7 3.09-.48 6.53-1.88 8.79-3.25 1.8.47 3.71.73 5.69.73 11.05 0 20-7.82 20-17.46C44 12.82 35.05 5 24 5Z"
                    fill="currentColor"
                  />
                  <text
                    x="24"
                    y="27"
                    textAnchor="middle"
                    fill="#0068FF"
                    fontSize="12.5"
                    fontWeight="800"
                    fontFamily="Arial, sans-serif"
                  >
                    Zalo
                  </text>
                </svg>
              </a>
              <button
                type="button"
                onClick={onClose}
                className="rounded-[10px] bg-[#102A5C] px-5 py-2.5 text-sm font-semibold text-white uppercase transition-colors hover:bg-[#3a3835]"
              >
                Đóng
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-[#102A5C]">Họ tên khách *</span>
                <input
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Nguyễn Văn An"
                  className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-[#102A5C]">Số điện thoại *</span>
                <input
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0912345678"
                  className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-[#102A5C]">Email (tùy chọn)</span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="khach@example.com"
                  className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-[#102A5C]">Số khách *</span>
                <input
                  required
                  type="number"
                  min={1}
                  max={6}
                  value={guests}
                  onChange={(e) => setGuests(Number(e.target.value))}
                  className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block text-sm">
                <span className="font-medium text-[#102A5C]">Ngày nhận phòng *</span>
                <input
                  required
                  type="date"
                  value={checkIn}
                  min={getOffsetDateIso(0)}
                  onChange={(e) => setCheckIn(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                />
              </label>

              <label className="block text-sm">
                <span className="font-medium text-[#102A5C]">Ngày trả phòng *</span>
                <input
                  required
                  type="date"
                  value={checkOut}
                  min={checkIn}
                  onChange={(e) => setCheckOut(e.target.value)}
                  className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
                />
              </label>
            </div>

            <label className="block text-sm">
              <span className="font-medium text-[#102A5C]">Ghi chú (tùy chọn)</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ví dụ: Nhận phòng trễ sau 18:00"
                className="mt-1 w-full rounded-[8px] border border-[#C5D4EC] bg-[#F7FAFF] px-3 py-2 text-sm focus:border-[#EB5F28] focus:bg-white focus:outline-none"
              />
            </label>

            {/* Live transparent price & 50% deposit breakdown before submit */}
            {(() => {
              const ciDate = checkIn ? new Date(`${checkIn}T00:00:00`) : null
              const coDate = checkOut ? new Date(`${checkOut}T00:00:00`) : null
              const nights =
                ciDate && coDate
                  ? Math.max(0, Math.round((coDate.getTime() - ciDate.getTime()) / (24 * 60 * 60 * 1000)))
                  : 0
              const estTotal = nights * room.pricePerNight
              const estDeposit = Math.floor(estTotal / 2)
              const estRemaining = Math.max(0, estTotal - estDeposit)
              return (
                <dl className="space-y-1.5 rounded-[10px] border border-[#D5E0F2] bg-[#F3F7FD] p-3.5 text-sm">
                  <div className="flex justify-between gap-2 text-xs text-[#526588]">
                    <dt>
                      Đơn giá ({formatVnd(room.pricePerNight)} × {nights} đêm)
                    </dt>
                    <dd className="font-medium text-[#102A5C] tabular-nums">
                      {nights > 0 ? formatVnd(estTotal) : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 border-t border-[#e0d9cc] pt-1.5">
                    <dt className="font-semibold text-[#102A5C]">Tiền cọc chuyển khoản (50%)</dt>
                    <dd className="font-bold text-[#EB5F28] tabular-nums">
                      {nights > 0 ? formatVnd(estDeposit) : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2 text-xs text-[#526588]">
                    <dt>Còn lại thanh toán tại khách sạn</dt>
                    <dd className="font-medium tabular-nums">
                      {nights > 0 ? formatVnd(estRemaining) : '—'}
                    </dd>
                  </div>
                </dl>
              )
            })()}

            <p className="text-xs text-[#526588]">
              Số tiền chính thức luôn được backend tính lại từ giá phòng trong cơ sở dữ liệu.
            </p>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onClose}
                className="rounded-[10px] border border-[#C5D4EC] px-5 py-2.5 text-sm font-medium text-[#475A7B] transition-colors hover:bg-[#f3efe8]"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-[10px] bg-[#EB5F28] px-6 py-2.5 text-sm font-semibold text-white uppercase transition-colors hover:bg-[#d6501c] disabled:opacity-60"
              >
                {isSubmitting && <LoaderCircle className="size-4 animate-spin" />}
                {isSubmitting ? 'Đang gửi…' : 'Gửi đặt phòng'}
              </button>
            </div>
          </form>
        )}
        </div>
      </div>
    </div>
  )
}
