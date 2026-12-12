'use client'

import { useState, type FormEvent } from 'react'
import { FieldError } from '@/components/hotel/data-states'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { ApiError } from '@/lib/hotel/api'
import { ROLE_OPTIONS } from '@/lib/hotel/constants'
import type { UserInput } from '@/lib/hotel/store'
import type { StaffRole, StaffUser } from '@/lib/hotel/types'

const USERNAME_PATTERN = /^[a-z0-9]+(\.[a-z0-9]+)*$/
const MIN_PASSWORD_LENGTH = 6

interface UserFormErrors {
  name?: string
  username?: string
  password?: string
  submit?: string
}

interface UserFormDialogProps {
  user: StaffUser | null
  existingUsers: StaffUser[]
  onSave: (input: UserInput) => Promise<void>
  onClose: () => void
}

export function UserFormDialog({ user, existingUsers, onSave, onClose }: UserFormDialogProps) {
  const [name, setName] = useState(user?.name ?? '')
  const [username, setUsername] = useState(user?.username ?? '')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<StaffRole>(user?.role ?? 'staff')
  const [active, setActive] = useState(user?.active ?? true)
  const [errors, setErrors] = useState<UserFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function validate(): UserFormErrors {
    const normalizedUsername = username.trim().toLowerCase()
    const nextErrors: UserFormErrors = {}
    if (name.trim().length < 2) nextErrors.name = 'Vui lòng nhập họ và tên.'
    if (!USERNAME_PATTERN.test(normalizedUsername) || normalizedUsername.length < 3) {
      nextErrors.username = 'Tên đăng nhập từ 3 ký tự, chỉ gồm chữ thường, số và dấu chấm.'
    } else if (existingUsers.some((item) => item.username === normalizedUsername && item.id !== user?.id)) {
      nextErrors.username = 'Tên đăng nhập đã được sử dụng.'
    }
    if (!user && password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Mật khẩu phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`
    } else if (user && password && password.length < MIN_PASSWORD_LENGTH) {
      nextErrors.password = `Mật khẩu mới phải có ít nhất ${MIN_PASSWORD_LENGTH} ký tự.`
    }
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
        id: user?.id,
        name: name.trim(),
        username: username.trim().toLowerCase(),
        role,
        active,
        ...(password ? { password } : {}),
      })
    } catch (err) {
      setErrors({ submit: err instanceof ApiError ? err.message : 'Không thể lưu tài khoản.' })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog defaultOpen onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{user ? 'Sửa tài khoản' : 'Thêm người dùng'}</DialogTitle>
          <DialogDescription>Chỉ quản trị viên được tạo hoặc chỉnh sửa tài khoản nhân viên.</DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          {errors.submit && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {errors.submit}
            </p>
          )}
          <div className="grid gap-1.5">
            <Label htmlFor="user-name">Họ và tên</Label>
            <Input
              id="user-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'user-name-error' : undefined}
            />
            {errors.name && <FieldError id="user-name-error">{errors.name}</FieldError>}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="user-username">Tên đăng nhập</Label>
            <Input
              id="user-username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              autoComplete="off"
              aria-invalid={Boolean(errors.username)}
              aria-describedby={errors.username ? 'user-username-error' : undefined}
            />
            {errors.username && <FieldError id="user-username-error">{errors.username}</FieldError>}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="user-password">{user ? 'Mật khẩu mới (để trống nếu giữ nguyên)' : 'Mật khẩu'}</Label>
            <Input
              id="user-password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="new-password"
              placeholder={user ? 'Nhập mật khẩu mới nếu muốn đổi' : 'Ít nhất 6 ký tự'}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? 'user-password-error' : undefined}
            />
            {errors.password && <FieldError id="user-password-error">{errors.password}</FieldError>}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="user-role">Vai trò</Label>
            <Select items={ROLE_OPTIONS} value={role} onValueChange={(value) => setRole((value ?? 'staff') as StaffRole)}>
              <SelectTrigger id="user-role" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLE_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
            <Label htmlFor="user-active" className="flex flex-col items-start gap-0.5">
              <span>Cho phép đăng nhập</span>
              <span className="text-xs font-normal text-muted-foreground">Tắt để khóa tài khoản tạm thời</span>
            </Label>
            <Switch id="user-active" checked={active} onCheckedChange={(checked) => setActive(checked === true)} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
              Hủy
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang lưu…' : user ? 'Lưu thay đổi' : 'Thêm người dùng'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
