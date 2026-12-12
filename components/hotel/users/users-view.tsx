'use client'

import { Plus, Search, Trash2, UserCog } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ErrorState, TableSkeleton } from '@/components/hotel/data-states'
import { PageHeader } from '@/components/hotel/page-header'
import { UserFormDialog } from '@/components/hotel/users/user-form-dialog'
import { UserTable } from '@/components/hotel/users/user-table'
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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { AccessDenied } from '@/components/hotel/access-denied'
import { ApiError } from '@/lib/hotel/api'
import { useAuth } from '@/lib/hotel/auth'
import { hasPermission } from '@/lib/hotel/permissions'
import { useHotelData, type UserInput } from '@/lib/hotel/store'
import type { StaffUser } from '@/lib/hotel/types'

export function UsersView() {
  const { user: currentUser } = useAuth()
  const { users, error, retry, saveUser, deleteUser } = useHotelData()
  const [query, setQuery] = useState('')
  const [editingUser, setEditingUser] = useState<StaffUser | null>(null)
  const [deletingUser, setDeletingUser] = useState<StaffUser | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  if (!currentUser || !hasPermission(currentUser.role, 'users:manage')) {
    return <AccessDenied />
  }

  const allUsers = users ?? []
  const normalizedQuery = query.trim().toLowerCase()
  const visibleUsers = allUsers.filter(
    (user) => !normalizedQuery || user.name.toLowerCase().includes(normalizedQuery) || user.username.toLowerCase().includes(normalizedQuery),
  )

  function openCreateForm() {
    setActionError(null)
    setEditingUser(null)
    setIsFormOpen(true)
  }

  function openEditForm(user: StaffUser) {
    setActionError(null)
    setEditingUser(user)
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
  }

  async function handleSave(input: UserInput) {
    setActionError(null)
    await saveUser(input)
    closeForm()
  }

  async function handleToggleActive(user: StaffUser, active: boolean) {
    setActionError(null)
    try {
      await saveUser({ ...user, active })
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Không thể cập nhật trạng thái tài khoản.')
    }
  }

  let content: React.ReactNode
  if (error) {
    content = <ErrorState onRetry={retry} />
  } else if (!users) {
    content = <TableSkeleton columns={5} />
  } else if (visibleUsers.length === 0) {
    content = <EmptyState icon={UserCog} title="Không tìm thấy người dùng" description="Thử tìm theo họ tên hoặc tên đăng nhập." />
  } else {
    content = (
      <UserTable
        users={visibleUsers}
        currentUserId={currentUser.id}
        onEdit={openEditForm}
        onDelete={(target) => {
          setActionError(null)
          setDeletingUser(target)
        }}
        onToggleActive={handleToggleActive}
      />
    )
  }

  async function handleConfirmDeleteUser() {
    if (!deletingUser) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await deleteUser(deletingUser.id)
      setDeletingUser(null)
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Không thể xóa tài khoản này.')
      setDeletingUser(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Người dùng"
        description="Quản lý tài khoản nhân viên lễ tân và quản trị viên."
        actions={
          <>
            <Badge variant="outline" className="border-transparent bg-accent text-accent-foreground">
              Chỉ quản trị viên
            </Badge>
            <Button onClick={openCreateForm} disabled={!users}>
              <Plus />
              Thêm người dùng
            </Button>
          </>
        }
      />

      {actionError && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
          {actionError}
        </p>
      )}

      <Card className="gap-0 py-0">
        <div className="border-b p-4">
          <div className="relative md:w-96">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm theo họ tên hoặc tên đăng nhập"
              aria-label="Tìm người dùng"
              className="pl-8"
            />
          </div>
        </div>
        {content}
      </Card>

      {isFormOpen && <UserFormDialog user={editingUser} existingUsers={allUsers} onSave={handleSave} onClose={closeForm} />}

      {deletingUser && (
        <AlertDialog open onOpenChange={(open) => { if (!open && !isDeleting) setDeletingUser(null) }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa tài khoản {deletingUser.name} (@{deletingUser.username})?</AlertDialogTitle>
              <AlertDialogDescription>
                Tài khoản sẽ bị xóa khỏi hệ thống và không thể đăng nhập lại. Thao tác này không thể hoàn tác.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={() => void handleConfirmDeleteUser()}>
                <Trash2 />
                {isDeleting ? 'Đang xóa…' : 'Xóa tài khoản'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
