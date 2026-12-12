'use client'

import { useState, type FormEvent } from 'react'
import { FieldError } from '@/components/hotel/data-states'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError } from '@/lib/hotel/api'
import type { CustomerInput } from '@/lib/hotel/store'
import type { Customer } from '@/lib/hotel/types'

const PHONE_PATTERN = /^(0|\+84)\d{9}$/
const ID_NUMBER_PATTERN = /^[A-Za-z0-9]{9,12}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type FieldName = 'name' | 'phone' | 'idNumber' | 'email' | 'submit'
type FormErrors = Partial<Record<FieldName, string>>

interface CustomerFormDialogProps {
  customer: Customer | null
  existingCustomers: Customer[]
  onSave: (input: CustomerInput) => Promise<void>
  onClose: () => void
}

export function CustomerFormDialog({ customer, existingCustomers, onSave, onClose }: CustomerFormDialogProps) {
  const [name, setName] = useState(customer?.name ?? '')
  const [phone, setPhone] = useState(customer?.phone ?? '')
  const [idNumber, setIdNumber] = useState(customer?.idNumber ?? '')
  const [email, setEmail] = useState(customer?.email ?? '')
  const [errors, setErrors] = useState<FormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(): FormErrors {
    const normalizedPhone = phone.replace(/\s/g, '')
    const trimmedEmail = email.trim()
    const nextErrors: FormErrors = {}

    if (name.trim().length < 2) nextErrors.name = 'Vui lòng nhập họ và tên (ít nhất 2 ký tự).'
    if (!PHONE_PATTERN.test(normalizedPhone)) {
      nextErrors.phone = 'Số điện thoại gồm 10 chữ số, bắt đầu bằng 0 hoặc +84.'
    } else if (existingCustomers.some((item) => item.phone === normalizedPhone && item.id !== customer?.id)) {
      nextErrors.phone = 'Số điện thoại này đã có trong danh sách khách hàng.'
    }
    if (!ID_NUMBER_PATTERN.test(idNumber.trim())) nextErrors.idNumber = 'CCCD gồm 9 hoặc 12 số, hoặc số hộ chiếu 9 đến 12 ký tự.'
    if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Email không đúng định dạng.'
    return nextErrors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setIsSubmitting(true)
    try {
      await onSave({
        id: customer?.id,
        name: name.trim(),
        phone: phone.replace(/\s/g, ''),
        idNumber: idNumber.trim().toUpperCase(),
        email: email.trim(),
      })
    } catch (err) {
      setErrors({ submit: err instanceof ApiError ? err.message : 'Không thể lưu thông tin khách hàng.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog defaultOpen onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{customer ? 'Sửa thông tin khách hàng' : 'Thêm khách hàng'}</DialogTitle>
          <DialogDescription>Thông tin giấy tờ được dùng để làm thủ tục nhận phòng.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {errors.submit && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {errors.submit}
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="customer-name">Họ và tên</Label>
            <Input
              id="customer-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              autoComplete="off"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'customer-name-error' : undefined}
            />
            {errors.name && <FieldError id="customer-name-error">{errors.name}</FieldError>}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="customer-phone">Số điện thoại</Label>
              <Input
                id="customer-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0912 345 678"
                autoComplete="off"
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? 'customer-phone-error' : undefined}
              />
              {errors.phone && <FieldError id="customer-phone-error">{errors.phone}</FieldError>}
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="customer-id">CCCD / Hộ chiếu</Label>
              <Input
                id="customer-id"
                value={idNumber}
                onChange={(event) => setIdNumber(event.target.value)}
                autoComplete="off"
                aria-invalid={Boolean(errors.idNumber)}
                aria-describedby={errors.idNumber ? 'customer-id-error' : undefined}
              />
              {errors.idNumber && <FieldError id="customer-id-error">{errors.idNumber}</FieldError>}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="customer-email">Email (không bắt buộc)</Label>
            <Input
              id="customer-email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="off"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'customer-email-error' : undefined}
            />
            {errors.email && <FieldError id="customer-email-error">{errors.email}</FieldError>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang lưu…' : customer ? 'Lưu thay đổi' : 'Thêm khách hàng'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
