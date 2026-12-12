'use client'

import { useState, type FormEvent } from 'react'
import { FieldError } from '@/components/hotel/data-states'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ApiError } from '@/lib/hotel/api'
import { BLOCKING_BOOKING_STATUSES, ROOM_TYPE_LABELS, ROOM_TYPE_OPTIONS, TODAY } from '@/lib/hotel/constants'
import { addDays, countNights, formatVND } from '@/lib/hotel/format'
import type { BookingDraft } from '@/lib/hotel/store'
import type { Booking, Customer, Room, RoomType } from '@/lib/hotel/types'

type InitialStatus = Extract<BookingDraft['status'], 'pending' | 'confirmed'>
type FormErrors = Partial<Record<'customer' | 'dates' | 'room' | 'submit', string>>

const INITIAL_STATUS_ITEMS: { value: InitialStatus; label: string }[] = [
  { value: 'confirmed', label: 'Đã xác nhận' },
  { value: 'pending', label: 'Chờ xác nhận' },
]

interface BookingCreateDialogProps {
  customers: Customer[]
  rooms: Room[]
  bookings: Booking[]
  onCreate: (draft: BookingDraft) => Promise<void>
  onClose: () => void
}

function isRoomFreeFor(room: Room, bookings: Booking[], checkIn: string, checkOut: string): boolean {
  return !bookings.some(
    (booking) =>
      booking.roomId === room.id &&
      BLOCKING_BOOKING_STATUSES.includes(booking.status) &&
      booking.checkIn < checkOut &&
      booking.checkOut > checkIn,
  )
}

export function BookingCreateDialog({ customers, rooms, bookings, onCreate, onClose }: BookingCreateDialogProps) {
  const [customerId, setCustomerId] = useState('')
  const [checkIn, setCheckIn] = useState(TODAY)
  const [checkOut, setCheckOut] = useState(addDays(TODAY, 1))
  const [roomType, setRoomType] = useState<RoomType | 'all'>('all')
  const [roomId, setRoomId] = useState('')
  const [initialStatus, setInitialStatus] = useState<InitialStatus>('confirmed')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  const nights = checkIn && checkOut ? countNights(checkIn, checkOut) : 0
  const hasValidDates = nights > 0 && checkIn >= TODAY
  const availableRooms = hasValidDates
    ? rooms.filter(
        (room) =>
          room.status !== 'maintenance' &&
          (roomType === 'all' || room.type === roomType) &&
          isRoomFreeFor(room, bookings, checkIn, checkOut),
      )
    : []
  const selectedRoom = availableRooms.find((room) => room.id === roomId)
  const selectedCustomer = customers.find((customer) => customer.id === customerId)
  const total = selectedRoom && hasValidDates ? nights * selectedRoom.pricePerNight : 0

  const customerItems = customers.map((customer) => ({ value: customer.id, label: `${customer.name} · ${customer.phone}` }))
  const roomItems = availableRooms.map((room) => ({
    value: room.id,
    label: `Phòng ${room.number} · ${ROOM_TYPE_LABELS[room.type]} · ${formatVND(room.pricePerNight)}/đêm`,
  }))
  const roomTypeItems = [{ value: 'all', label: 'Tất cả loại phòng' }, ...ROOM_TYPE_OPTIONS]

  function validate(): FormErrors {
    const nextErrors: FormErrors = {}
    if (!selectedCustomer) nextErrors.customer = 'Vui lòng chọn khách hàng.'

    if (!checkIn || !checkOut) {
      nextErrors.dates = 'Vui lòng chọn ngày nhận và trả phòng.'
    } else if (checkIn < TODAY) {
      nextErrors.dates = 'Ngày nhận phòng không được trước hôm nay.'
    } else if (checkOut <= checkIn) {
      nextErrors.dates = 'Ngày trả phòng phải sau ngày nhận phòng.'
    }

    if (!nextErrors.dates && !selectedRoom) {
      nextErrors.room = 'Vui lòng chọn phòng còn trống trong khoảng ngày đã chọn.'
    }
    return nextErrors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0 || !selectedRoom) return

    setIsSubmitting(true)
    try {
      await onCreate({
        customerId,
        roomId: selectedRoom.id,
        checkIn,
        checkOut,
        pricePerNight: selectedRoom.pricePerNight,
        status: initialStatus,
      })
    } catch (err) {
      setErrors({ submit: err instanceof ApiError ? err.message : 'Không thể tạo đặt phòng.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Sheet defaultOpen onOpenChange={(open) => { if (!open) onClose() }}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-[440px]">
        <SheetHeader>
          <SheetTitle className="font-serif text-xl">Tạo đặt phòng</SheetTitle>
          <SheetDescription>Chỉ hiển thị phòng còn trống trong khoảng ngày bạn chọn.</SheetDescription>
        </SheetHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4 px-4 pb-4">
          {errors.submit && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {errors.submit}
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="booking-customer">Khách hàng</Label>
            <Select
              items={customerItems}
              value={customerId}
              onValueChange={(value) => setCustomerId(String(value ?? ''))}
            >
              <SelectTrigger id="booking-customer" className="w-full" aria-invalid={Boolean(errors.customer)}>
                <SelectValue placeholder="Chọn khách hàng" />
              </SelectTrigger>
              <SelectContent>
                {customerItems.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.customer && <FieldError id="booking-customer-error">{errors.customer}</FieldError>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="booking-check-in">Ngày nhận phòng</Label>
              <Input
                id="booking-check-in"
                type="date"
                min={TODAY}
                value={checkIn}
                onChange={(event) => {
                  setCheckIn(event.target.value)
                  setRoomId('')
                }}
              />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="booking-check-out">Ngày trả phòng</Label>
              <Input
                id="booking-check-out"
                type="date"
                min={checkIn || TODAY}
                value={checkOut}
                onChange={(event) => {
                  setCheckOut(event.target.value)
                  setRoomId('')
                }}
              />
            </div>
          </div>
          {errors.dates && <FieldError id="booking-dates-error">{errors.dates}</FieldError>}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="booking-room-type">Loại phòng</Label>
              <Select items={roomTypeItems} value={roomType} onValueChange={(value) => { setRoomType((value ?? 'all') as RoomType | 'all'); setRoomId('') }}>
                <SelectTrigger id="booking-room-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roomTypeItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="booking-room">Phòng trống</Label>
              <Select
                items={roomItems}
                value={roomId}
                onValueChange={(value) => setRoomId(String(value ?? ''))}
                disabled={!hasValidDates}
              >
                <SelectTrigger id="booking-room" className="w-full" aria-invalid={Boolean(errors.room)}>
                  <SelectValue placeholder={hasValidDates ? `${availableRooms.length} phòng trống` : 'Chọn ngày trước'} />
                </SelectTrigger>
                <SelectContent>
                  {roomItems.map((item) => (
                    <SelectItem key={item.value} value={item.value}>
                      {item.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.room && <FieldError id="booking-room-error">{errors.room}</FieldError>}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="booking-status">Trạng thái ban đầu</Label>
            <Select
              items={INITIAL_STATUS_ITEMS}
              value={initialStatus}
              onValueChange={(value) => setInitialStatus((value ?? 'confirmed') as InitialStatus)}
            >
              <SelectTrigger id="booking-status" className="w-full sm:w-64">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {INITIAL_STATUS_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <dl className="grid grid-cols-3 gap-3 rounded-lg bg-muted p-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Số đêm</dt>
              <dd className="font-medium tabular-nums">{hasValidDates ? nights : '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Đơn giá</dt>
              <dd className="font-medium tabular-nums">{selectedRoom ? formatVND(selectedRoom.pricePerNight) : '—'}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Tổng tiền</dt>
              <dd className="font-semibold tabular-nums">{total > 0 ? formatVND(total) : '—'}</dd>
            </div>
          </dl>

          <SheetFooter className="px-0 pt-2">
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang tạo…' : 'Tạo đặt phòng'}
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  )
}
