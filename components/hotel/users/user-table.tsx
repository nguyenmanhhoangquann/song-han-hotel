import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ROLE_LABELS } from '@/lib/hotel/constants'
import type { StaffUser } from '@/lib/hotel/types'

interface UserTableProps {
  users: StaffUser[]
  currentUserId?: string
  onEdit: (user: StaffUser) => void
  onDelete: (user: StaffUser) => void
  onToggleActive: (user: StaffUser, active: boolean) => void
}

export function UserTable({ users, currentUserId, onEdit, onDelete, onToggleActive }: UserTableProps) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Họ và tên</TableHead>
          <TableHead>Tên đăng nhập</TableHead>
          <TableHead>Vai trò</TableHead>
          <TableHead>Hoạt động</TableHead>
          <TableHead className="w-12">
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => (
          <TableRow key={user.id}>
            <TableCell className="font-medium">{user.name}</TableCell>
            <TableCell className="text-muted-foreground">{user.username}</TableCell>
            <TableCell>{ROLE_LABELS[user.role]}</TableCell>
            <TableCell>
              <div className="flex items-center gap-2">
                <Switch
                  checked={user.active}
                  onCheckedChange={(checked) => onToggleActive(user, checked === true)}
                  aria-label={`Cho phép ${user.name} đăng nhập`}
                />
                <span className="text-sm text-muted-foreground">{user.active ? 'Đang hoạt động' : 'Đã khóa'}</span>
              </div>
            </TableCell>
            <TableCell>
              <div className="flex justify-end gap-1">
                <Button variant="ghost" size="icon-sm" aria-label={`Sửa ${user.name}`} onClick={() => onEdit(user)}>
                  <Pencil />
                </Button>
                {user.id !== currentUserId && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Xóa ${user.name}`}
                    onClick={() => onDelete(user)}
                  >
                    <Trash2 />
                  </Button>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
