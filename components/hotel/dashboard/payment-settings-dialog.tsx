'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { AlertCircle, CheckCircle2, LoaderCircle, QrCode } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError, apiRequest } from '@/lib/hotel/api'
import type { PaymentSettings } from '@/lib/hotel/types'

interface PaymentSettingsDialogProps {
  onClose: () => void
}

export function PaymentSettingsDialog({ onClose }: PaymentSettingsDialogProps) {
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const [qrImageUrl, setQrImageUrl] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [savedNotice, setSavedNotice] = useState(false)

  useEffect(() => {
    let active = true
    async function load() {
      setIsLoading(true)
      try {
        const data = await apiRequest<PaymentSettings>('/api/settings/payment')
        if (active) {
          setBankName(data.bankName)
          setAccountNumber(data.accountNumber)
          setAccountName(data.accountName)
          setQrImageUrl(data.qrImageUrl)
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof ApiError ? err.message : 'Không tải được cấu hình thanh toán.')
        }
      } finally {
        if (active) setIsLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [])

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setErrorMessage(null)
    setSavedNotice(false)
    try {
      await apiRequest<PaymentSettings>('/api/settings/payment', {
        method: 'PUT',
        body: JSON.stringify({ bankName, accountNumber, accountName, qrImageUrl }),
      })
      setSavedNotice(true)
    } catch (err) {
      setErrorMessage(err instanceof ApiError ? err.message : 'Không thể lưu cấu hình thanh toán.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSaving) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-serif">
            <QrCode className="size-5 text-[#EB5F28]" />
            Cấu hình QR &amp; Tài khoản nhận cọc
          </DialogTitle>
          <DialogDescription>
            Để trống tất cả nếu chưa có QR thật — website sẽ hiển thị “Vui lòng liên hệ khách sạn để
            thanh toán”. Không nhập mật khẩu ngân hàng hay thông tin thẻ.
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
            <LoaderCircle className="size-4 animate-spin" />
            Đang tải cấu hình…
          </div>
        ) : (
          <form onSubmit={handleSave} className="grid gap-3.5">
            {errorMessage && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
            {savedNotice && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>Đã lưu cấu hình nhận tiền thành công.</span>
              </div>
            )}

            <div className="grid gap-1.5">
              <Label htmlFor="ps-bank">Tên ngân hàng</Label>
              <Input id="ps-bank" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="Ví dụ: Vietcombank" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ps-acc">Số tài khoản</Label>
              <Input id="ps-acc" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Nhập số tài khoản nhận tiền" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ps-name">Tên chủ tài khoản</Label>
              <Input id="ps-name" value={accountName} onChange={(e) => setAccountName(e.target.value)} placeholder="Ví dụ: KHACH SAN SONG HAN" />
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="ps-qr">Đường dẫn ảnh QR thật (tùy chọn)</Label>
              <Input id="ps-qr" value={qrImageUrl} onChange={(e) => setQrImageUrl(e.target.value)} placeholder="https://... hoặc /images/qr-songhan.png" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
                Đóng
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <LoaderCircle className="animate-spin" />}
                Lưu cấu hình
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
