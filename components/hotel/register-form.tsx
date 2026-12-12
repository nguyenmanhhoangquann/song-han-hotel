'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useState, type FormEvent } from 'react'
import { AlertCircle, Eye, EyeOff, Hotel, LoaderCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError, apiRequest, setAuthToken } from '@/lib/hotel/api'
import { HOTEL_NAME } from '@/lib/hotel/constants'
import type { StaffUser } from '@/lib/hotel/types'

export function RegisterForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const roomParam = searchParams.get('room')

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    try {
      const result = await apiRequest<{ token: string; user: StaffUser }>('/api/public/register', {
        method: 'POST',
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.trim(),
          email: email.trim(),
          username: username.trim().toLowerCase(),
          password,
        }),
      })
      setAuthToken(result.token, true)
      if (roomParam) {
        router.push(`/?book=${encodeURIComponent(roomParam)}#explore-rooms`)
      } else {
        router.push('/#explore-rooms')
      }
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Đăng ký thất bại. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card className="w-full max-w-md rounded-[14px] border-[#D5E0F2] bg-white shadow-lg">
      <CardHeader className="items-center pb-2 text-center">
        <span className="flex size-12 items-center justify-center rounded-[12px] bg-[#102A5C] text-[#F7B296] shadow-xs">
          <Hotel className="size-5" aria-hidden />
        </span>
        <p className="mt-2 text-[11px] font-semibold tracking-[0.22em] text-[#EB5F28] uppercase">
          Đăng ký tài khoản khách hàng
        </p>
        <CardTitle className="font-serif text-[26px] font-bold text-[#102A5C]">{HOTEL_NAME}</CardTitle>
        <CardDescription className="text-sm text-[#526588]">
          {roomParam
            ? 'Vui lòng đăng ký tài khoản để tiếp tục đặt phòng của bạn'
            : 'Tạo tài khoản nhanh để đặt phòng và theo dõi đơn đặt cọc'}
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} className="grid gap-3.5">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5">
              <Label htmlFor="reg-name" className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
                Họ và tên *
              </Label>
              <Input
                id="reg-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nguyễn Văn An"
                className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] focus-visible:bg-white"
              />
            </div>

            <div className="grid gap-1.5">
              <Label htmlFor="reg-phone" className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
                Số điện thoại *
              </Label>
              <Input
                id="reg-phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] focus-visible:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="reg-email" className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
              Email (tùy chọn)
            </Label>
            <Input
              id="reg-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="khach@example.com"
              className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] focus-visible:bg-white"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="reg-username" className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
              Tên đăng nhập *
            </Label>
            <Input
              id="reg-username"
              required
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Ví dụ: vanan99"
              className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] focus-visible:bg-white"
            />
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="reg-password" className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
              Mật khẩu * (tối thiểu 5 ký tự)
            </Label>
            <div className="relative">
              <Input
                id="reg-password"
                required
                minLength={5}
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu"
                className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] pr-10 focus-visible:bg-white"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2 text-[#526588]"
                onClick={() => setIsPasswordVisible((v) => !v)}
                aria-label={isPasswordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              >
                {isPasswordVisible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </div>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-1 h-10 w-full rounded-[10px] bg-[#EB5F28] text-sm font-semibold tracking-wide text-white uppercase shadow-sm hover:bg-[#d6501c]"
          >
            {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden />}
            {isSubmitting ? 'Đang đăng ký…' : 'Đăng ký & Tiếp tục đặt phòng'}
          </Button>

          <p className="pt-2 text-center text-xs text-[#526588]">
            Đã có tài khoản?{' '}
            <Link href="/login" className="font-semibold text-[#EB5F28] hover:underline">
              Đăng nhập ngay
            </Link>
          </p>
        </form>
      </CardContent>
    </Card>
  )
}
