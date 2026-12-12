import { Eye, Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import type { Customer } from '@/lib/hotel/types'

interface CustomerTableProps {
  customers: Customer[]
  bookingCountByCustomer: Map<string, number>
  selectedIds: Set<string>
  onToggleSelect: (customerId: string) => void
  onToggleSelectAll: () => void
  onView: (customer: Customer) => void
  onEdit: (customer: Customer) => void
  onDelete: (customer: Customer) => void
}

export function CustomerTable({
  customers,
  bookingCountByCustomer,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onView,
  onEdit,
  onDelete,
}: CustomerTableProps) {
  const deletableCustomers = customers.filter((c) => (bookingCountByCustomer.get(c.id) ?? 0) === 0)
  const allDeletableSelected =
    deletableCustomers.length > 0 && deletableCustomers.every((c) => selectedIds.has(c.id))

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="w-10">
            <Checkbox
              checked={allDeletableSelected}
              disabled={deletableCustomers.length === 0}
              onCheckedChange={() => onToggleSelectAll()}
              aria-label="Chọn tất cả khách hàng có thể xóa"
            />
          </TableHead>
          <TableHead>Họ và tên</TableHead>
          <TableHead>Số điện thoại</TableHead>
          <TableHead>CCCD / Hộ chiếu</TableHead>
          <TableHead>Email</TableHead>
          <TableHead className="text-right">Lượt đặt</TableHead>
          <TableHead className="w-28">
            <span className="sr-only">Thao tác</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {customers.map((customer) => {
          const bookingCount = bookingCountByCustomer.get(customer.id) ?? 0
          const hasBookings = bookingCount > 0
          return (
            <TableRow key={customer.id}>
              <TableCell>
                <Checkbox
                  checked={selectedIds.has(customer.id)}
                  disabled={hasBookings}
                  onCheckedChange={() => onToggleSelect(customer.id)}
                  aria-label={`Chọn khách hàng ${customer.name}`}
                />
              </TableCell>
              <TableCell>
                <Button variant="link" className="h-auto p-0 font-medium text-foreground" onClick={() => onView(customer)}>
                  {customer.name}
                </Button>
              </TableCell>
              <TableCell className="tabular-nums">{customer.phone}</TableCell>
              <TableCell className="tabular-nums">{customer.idNumber}</TableCell>
              <TableCell className="text-muted-foreground">{customer.email || '—'}</TableCell>
              <TableCell className="text-right tabular-nums">{bookingCount}</TableCell>
              <TableCell>
                <div className="flex justify-end gap-1">
                  <Button variant="ghost" size="icon-sm" aria-label={`Xem chi tiết ${customer.name}`} onClick={() => onView(customer)}>
                    <Eye />
                  </Button>
                  <Button variant="ghost" size="icon-sm" aria-label={`Sửa thông tin ${customer.name}`} onClick={() => onEdit(customer)}>
                    <Pencil />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                    aria-label={`Xóa khách hàng ${customer.name}`}
                    onClick={() => onDelete(customer)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
