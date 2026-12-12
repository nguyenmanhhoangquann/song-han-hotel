'use client'

import { useState, type FormEvent } from 'react'
import { FieldError } from '@/components/hotel/data-states'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError } from '@/lib/hotel/api'
import { ROOM_STATUS_OPTIONS, ROOM_TYPE_CAPACITY, ROOM_TYPE_OPTIONS } from '@/lib/hotel/constants'
import { formatVND } from '@/lib/hotel/format'
import type { RoomInput } from '@/lib/hotel/store'
import type { Room, RoomStatus, RoomType } from '@/lib/hotel/types'

const MIN_ROOM_PRICE = 100000
const MAX_CAPACITY = 6
const ROOM_NUMBER_PATTERN = /^\d{3}$/

interface RoomFormErrors {
  number?: string
  capacity?: string
  price?: string
  submit?: string
}

interface RoomFormDialogProps {
  room: Room | null
  existingRooms: Room[]
  onSave: (input: RoomInput) => Promise<void>
  onClose: () => void
}

export function RoomFormDialog({ room, existingRooms, onSave, onClose }: RoomFormDialogProps) {
  const [number, setNumber] = useState(room?.number ?? '')
  const [type, setType] = useState<RoomType>(room?.type ?? 'standard')
  const [capacity, setCapacity] = useState(String(room?.capacity ?? ROOM_TYPE_CAPACITY.standard))
  const [price, setPrice] = useState(String(room?.pricePerNight ?? 650000))
  const [status, setStatus] = useState<RoomStatus>(room?.status ?? 'available')
  const [errors, setErrors] = useState<RoomFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function handleTypeChange(nextType: RoomType) {
    setType(nextType)
    setCapacity(String(ROOM_TYPE_CAPACITY[nextType]))
  }

  function validate(): RoomFormErrors {
    const trimmedNumber = number.trim()
    const capacityValue = Number(capacity)
    const priceValue = Number(price)
    const nextErrors: RoomFormErrors = {}

    if (!ROOM_NUMBER_PATTERN.test(trimmedNumber)) {
      nextErrors.number = 'Số phòng gồm 3 chữ số, ví dụ 305.'
    } else if (existingRooms.some((item) => item.number === trimmedNumber && item.id !== room?.id)) {
      nextErrors.number = 'Số phòng này đã tồn tại.'
    }
    if (!Number.isInteger(capacityValue) || capacityValue < 1 || capacityValue > MAX_CAPACITY) {
      nextErrors.capacity = `Sức chứa từ 1 đến ${MAX_CAPACITY} khách.`
    }
    if (!Number.isInteger(priceValue) || priceValue < MIN_ROOM_PRICE) {
      nextErrors.price = `Giá tối thiểu là ${formatVND(MIN_ROOM_PRICE)} mỗi đêm.`
    }
    return nextErrors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    const trimmedNumber = number.trim()
    setIsSubmitting(true)
    try {
      await onSave({
        id: room?.id,
        number: trimmedNumber,
        floor: Math.floor(Number(trimmedNumber) / 100),
        type,
        capacity: Number(capacity),
        pricePerNight: Number(price),
        status,
      })
    } catch (err) {
      setErrors({ submit: err instanceof ApiError ? err.message : 'Không thể lưu thông tin phòng.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog defaultOpen onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{room ? `Sửa phòng ${room.number}` : 'Thêm phòng mới'}</DialogTitle>
          <DialogDescription>Thông tin này dùng để nhận đặt phòng và tính giá lưu trú.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {errors.submit && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {errors.submit}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="room-number">Số phòng</Label>
              <Input
                id="room-number"
                value={number}
                onChange={(event) => setNumber(event.target.value)}
                inputMode="numeric"
                maxLength={3}
                placeholder="Ví dụ: 305"
                aria-invalid={Boolean(errors.number)}
                aria-describedby={errors.number ? 'room-number-error' : undefined}
              />
              {errors.number && <FieldError id="room-number-error">{errors.number}</FieldError>}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="room-type">Loại phòng</Label>
              <Select items={ROOM_TYPE_OPTIONS} value={type} onValueChange={(value) => handleTypeChange(value as RoomType)}>
                <SelectTrigger id="room-type" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {ROOM_TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="room-capacity">Sức chứa (khách)</Label>
              <Input
                id="room-capacity"
                type="number"
                min={1}
                max={MAX_CAPACITY}
                value={capacity}
                onChange={(event) => setCapacity(event.target.value)}
                aria-invalid={Boolean(errors.capacity)}
                aria-describedby={errors.capacity ? 'room-capacity-error' : undefined}
              />
              {errors.capacity && <FieldError id="room-capacity-error">{errors.capacity}</FieldError>}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="room-price">Giá mỗi đêm (VND)</Label>
              <Input
                id="room-price"
                type="number"
                min={MIN_ROOM_PRICE}
                step={10000}
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                aria-invalid={Boolean(errors.price)}
                aria-describedby={errors.price ? 'room-price-error' : 'room-price-hint'}
              />
              {errors.price ? (
                <FieldError id="room-price-error">{errors.price}</FieldError>
              ) : (
                <p id="room-price-hint" className="text-xs text-muted-foreground">
                  {formatVND(Number(price) || 0)} mỗi đêm
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="room-status">Trạng thái</Label>
            <Select items={ROOM_STATUS_OPTIONS} value={status} onValueChange={(value) => setStatus(value as RoomStatus)}>
              <SelectTrigger id="room-status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROOM_STATUS_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang lưu…' : room ? 'Lưu thay đổi' : 'Thêm phòng'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
