'use client'

import { useRouter } from 'next/navigation'
import { useId, useRef, useState, type FormEvent } from 'react'
import { AlertCircle, Eye, EyeOff, Hotel, LoaderCircle, ShieldCheck, UserRound } from 'lucide-react'
import { FieldError } from '@/components/hotel/data-states'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ApiError, apiRequest, setAuthToken } from '@/lib/hotel/api'
import { HOTEL_NAME } from '@/lib/hotel/constants'
import type { StaffUser } from '@/lib/hotel/types'

const MIN_PASSWORD_LENGTH = 5

interface FieldErrors {
  username?: string
  password?: string
}

export function LoginForm() {
  const router = useRouter()
  const fieldId = useId()
  const passwordInputRef = useRef<HTMLInputElement>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(false)
  const [isPasswordVisible, setIsPasswordVisible] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(): FieldErrors {
    const errors: FieldErrors = {}
    if (!username.trim()) errors.username = 'Vui lòng nhập tên đăng nhập.'
    if (!password) errors.password = 'Vui lòng nhập mật khẩu.'
    else if (password.length < MIN_PASSWORD_LENGTH)
      errors.password = `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`
    return errors
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors = validate()
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length > 0) return

    setIsSubmitting(true)
    try {
      const result = await apiRequest<{ token: string; user: StaffUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          username: username.trim().toLowerCase(),
          password,
          rememberMe,
        }),
      })
      setAuthToken(result.token, rememberMe)
      if (result.user.role === 'admin') {
        router.push('/dashboard')
      } else if (result.user.role === 'staff') {
        router.push('/bookings')
      } else {
        router.push('/#explore-rooms')
      }
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Đăng nhập thất bại. Vui lòng thử lại.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const usernameErrorId = `${fieldId}-username-error`
  const passwordErrorId = `${fieldId}-password-error`

  return (
    <Card className="w-full max-w-sm rounded-[14px] border-[#D5E0F2] bg-white shadow-lg">
      <CardHeader className="items-center pb-2 text-center">
        <span className="flex size-12 items-center justify-center rounded-[12px] bg-[#102A5C] text-[#F7B296] shadow-xs">
          <Hotel className="size-5" aria-hidden />
        </span>
        <p className="mt-2 text-[11px] font-semibold tracking-[0.22em] text-[#EB5F28] uppercase">
          Đăng nhập nội bộ
        </p>
        <CardTitle className="font-serif text-[26px] font-bold text-[#102A5C]">{HOTEL_NAME}</CardTitle>
        <CardDescription className="text-[15px] text-[#526588]">
          Dành cho Quản trị viên và Lễ tân khách sạn
        </CardDescription>
      </CardHeader>

      <CardContent className="pt-4">
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {formError && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid gap-1.5">
            <Label htmlFor={`${fieldId}-username`} className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
              Tên đăng nhập
            </Label>
            <Input
              id={`${fieldId}-username`}
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              aria-invalid={Boolean(fieldErrors.username)}
              aria-describedby={fieldErrors.username ? usernameErrorId : undefined}
              placeholder="Ví dụ: thuha hoặc khang.tran"
              className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] focus-visible:bg-white"
            />
            {fieldErrors.username && <FieldError id={usernameErrorId}>{fieldErrors.username}</FieldError>}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor={`${fieldId}-password`} className="text-xs font-semibold tracking-wide text-[#102A5C] uppercase">
              Mật khẩu
            </Label>
            <div className="relative">
              <Input
                ref={passwordInputRef}
                id={`${fieldId}-password`}
                name="password"
                type={isPasswordVisible ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? passwordErrorId : undefined}
                placeholder="Nhập mật khẩu"
                className="h-10 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] pr-10 focus-visible:bg-white"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="absolute top-1/2 right-1 -translate-y-1/2 text-[#526588] hover:text-[#102A5C]"
                onClick={() => setIsPasswordVisible((value) => !value)}
                aria-label={isPasswordVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                aria-pressed={isPasswordVisible}
              >
                {isPasswordVisible ? <EyeOff /> : <Eye />}
              </Button>
            </div>
            {fieldErrors.password && <FieldError id={passwordErrorId}>{fieldErrors.password}</FieldError>}
          </div>

          <div className="flex items-center gap-2">
            <Checkbox
              id={`${fieldId}-remember`}
              checked={rememberMe}
              onCheckedChange={(checked) => setRememberMe(checked === true)}
            />
            <Label htmlFor={`${fieldId}-remember`} className="font-normal text-[#526588]">
              Ghi nhớ đăng nhập
            </Label>
          </div>

          <Button
            type="submit"
            className="h-10 w-full rounded-[10px] bg-[#EB5F28] text-sm font-semibold tracking-wide text-white uppercase shadow-sm hover:bg-[#d6501c]"
            disabled={isSubmitting}
          >
            {isSubmitting && <LoaderCircle className="animate-spin" aria-hidden />}
            {isSubmitting ? 'Đang đăng nhập…' : 'Đăng nhập'}
          </Button>

          <div className="border-t border-[#DCE6F5] pt-4">
            <p className="mb-2.5 text-center text-xs font-medium text-[#526588]">
              Chọn nhanh vai trò đăng nhập
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] text-[#102A5C] hover:border-[#EB5F28] hover:bg-[#FDECE4] hover:text-[#B84214]"
                onClick={() => {
                  setUsername('thuha')
                  setFieldErrors({})
                  setFormError(null)
                  passwordInputRef.current?.focus()
                }}
              >
                <ShieldCheck className="size-3.5 text-[#EB5F28]" aria-hidden />
                Admin (thuha)
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 rounded-[10px] border-[#C5D4EC] bg-[#F7FAFF] text-[#102A5C] hover:border-[#EB5F28] hover:bg-[#FDECE4] hover:text-[#B84214]"
                onClick={() => {
                  setUsername('khang.tran')
                  setFieldErrors({})
                  setFormError(null)
                  passwordInputRef.current?.focus()
                }}
              >
                <UserRound className="size-3.5 text-[#EB5F28]" aria-hidden />
                Lễ tân
              </Button>
            </div>
            <p className="mt-3 text-center text-xs text-[#526588]">
              Khách chưa có tài khoản?{' '}
              <a href="/register" className="font-semibold text-[#EB5F28] hover:underline">
                Đăng ký ngay
              </a>
            </p>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
