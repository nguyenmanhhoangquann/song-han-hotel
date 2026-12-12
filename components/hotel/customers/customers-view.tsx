'use client'

import { Plus, Search, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { CustomerDetailDialog } from '@/components/hotel/customers/customer-detail-dialog'
import { CustomerFormDialog } from '@/components/hotel/customers/customer-form-dialog'
import { CustomerTable } from '@/components/hotel/customers/customer-table'
import { EmptyState, ErrorState, TableSkeleton } from '@/components/hotel/data-states'
import { PageHeader } from '@/components/hotel/page-header'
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
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { ApiError } from '@/lib/hotel/api'
import { useHotelData, type CustomerInput } from '@/lib/hotel/store'
import type { Customer } from '@/lib/hotel/types'

export function CustomersView() {
  const { customers, bookings, rooms, error, retry, saveCustomer, deleteCustomer, bulkDeleteCustomers } = useHotelData()
  const [query, setQuery] = useState('')
  const [detailCustomerId, setDetailCustomerId] = useState<string | null>(null)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(null)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [isBulkDeleteOpen, setIsBulkDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)

  const allCustomers = customers ?? []
  const allBookings = bookings ?? []
  const allRooms = rooms ?? []

  const normalizedQuery = query.trim().toLowerCase()
  const visibleCustomers = allCustomers.filter(
    (customer) =>
      !normalizedQuery ||
      [customer.name, customer.phone, customer.idNumber, customer.email].some((value) =>
        value.toLowerCase().includes(normalizedQuery),
      ),
  )

  const bookingCountByCustomer = new Map<string, number>()
  for (const booking of allBookings) {
    bookingCountByCustomer.set(booking.customerId, (bookingCountByCustomer.get(booking.customerId) ?? 0) + 1)
  }
  const roomById = new Map(allRooms.map((room) => [room.id, room]))
  const detailCustomer = allCustomers.find((customer) => customer.id === detailCustomerId) ?? null

  function openCreateForm() {
    setEditingCustomer(null)
    setIsFormOpen(true)
  }

  function openEditForm(customer: Customer) {
    setDetailCustomerId(null)
    setEditingCustomer(customer)
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
  }

  async function handleSave(input: CustomerInput) {
    await saveCustomer(input)
    closeForm()
  }

  const deletableVisible = visibleCustomers.filter((c) => (bookingCountByCustomer.get(c.id) ?? 0) === 0)
  const selectedCount = Array.from(selectedIds).filter((id) =>
    allCustomers.some((c) => c.id === id && (bookingCountByCustomer.get(c.id) ?? 0) === 0),
  ).length

  function handleToggleSelect(customerId: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(customerId)) next.delete(customerId)
      else next.add(customerId)
      return next
    })
  }

  function handleToggleSelectAll() {
    const allSelected = deletableVisible.length > 0 && deletableVisible.every((c) => selectedIds.has(c.id))
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allSelected) {
        for (const c of deletableVisible) next.delete(c.id)
      } else {
        for (const c of deletableVisible) next.add(c.id)
      }
      return next
    })
  }

  async function handleConfirmBulkDelete() {
    const ids = Array.from(selectedIds)
    if (ids.length === 0) return
    setIsDeleting(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const res = await bulkDeleteCustomers(ids)
      setSelectedIds(new Set())
      setIsBulkDeleteOpen(false)
      if (res.skippedWithBookings.length > 0) {
        setActionSuccess(
          `Đã xóa ${res.deletedIds.length} khách hàng. Bỏ qua ${res.skippedWithBookings.length} khách hàng đã có lịch sử đặt phòng.`,
        )
      } else {
        setActionSuccess(`Đã xóa ${res.deletedIds.length} khách hàng thành công.`)
      }
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Không thể xóa các khách hàng đã chọn.')
      setIsBulkDeleteOpen(false)
    } finally {
      setIsDeleting(false)
    }
  }

  let content: React.ReactNode
  if (error) {
    content = <ErrorState onRetry={retry} />
  } else if (!customers) {
    content = <TableSkeleton columns={7} />
  } else if (visibleCustomers.length === 0) {
    content = (
      <EmptyState
        icon={Users}
        title="Không tìm thấy khách hàng"
        description="Thử tìm theo tên, số điện thoại hoặc số giấy tờ khác."
      />
    )
  } else {
    content = (
      <CustomerTable
        customers={visibleCustomers}
        bookingCountByCustomer={bookingCountByCustomer}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onToggleSelectAll={handleToggleSelectAll}
        onView={(customer) => setDetailCustomerId(customer.id)}
        onEdit={openEditForm}
        onDelete={(customer) => {
          setActionError(null)
          setActionSuccess(null)
          setDeletingCustomer(customer)
        }}
      />
    )
  }

  async function handleConfirmDeleteCustomer() {
    if (!deletingCustomer) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await deleteCustomer(deletingCustomer.id)
      setDeletingCustomer(null)
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Không thể xóa khách hàng này.')
      setDeletingCustomer(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Khách hàng"
        description={customers ? `${allCustomers.length} khách hàng đã lưu` : 'Đang tải dữ liệu khách hàng'}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {selectedCount > 0 && (
              <Button
                variant="destructive"
                onClick={() => {
                  setActionError(null)
                  setIsBulkDeleteOpen(true)
                }}
              >
                <Trash2 />
                Xóa đã chọn ({selectedCount})
              </Button>
            )}
            <Button onClick={openCreateForm} disabled={!customers}>
              <Plus />
              Thêm khách hàng
            </Button>
          </div>
        }
      />

      {actionSuccess && (
        <p role="status" className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700">
          {actionSuccess}
        </p>
      )}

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
              placeholder="Tìm theo tên, số điện thoại, CCCD hoặc email"
              aria-label="Tìm khách hàng"
              className="pl-8"
            />
          </div>
        </div>
        {content}
      </Card>

      {detailCustomer && (
        <CustomerDetailDialog
          customer={detailCustomer}
          bookings={allBookings.filter((booking) => booking.customerId === detailCustomer.id)}
          roomById={roomById}
          onEdit={() => openEditForm(detailCustomer)}
          onClose={() => setDetailCustomerId(null)}
        />
      )}

      {isFormOpen && (
        <CustomerFormDialog
          customer={editingCustomer}
          existingCustomers={allCustomers}
          onSave={handleSave}
          onClose={closeForm}
        />
      )}

      {deletingCustomer && (
        <AlertDialog open onOpenChange={(open) => { if (!open && !isDeleting) setDeletingCustomer(null) }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa khách hàng {deletingCustomer.name}?</AlertDialogTitle>
              <AlertDialogDescription>
                Nếu khách hàng đã có đặt phòng trong hệ thống, thao tác xóa sẽ bị chặn để bảo toàn dữ liệu.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={() => void handleConfirmDeleteCustomer()}>
                <Trash2 />
                {isDeleting ? 'Đang xóa…' : 'Xóa khách hàng'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      {isBulkDeleteOpen && (
        <AlertDialog open onOpenChange={(open) => { if (!open && !isDeleting) setIsBulkDeleteOpen(false) }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa {selectedCount} khách hàng đã chọn?</AlertDialogTitle>
              <AlertDialogDescription>
                Thao tác này sẽ xóa vĩnh viễn các khách hàng đã tích chọn (chỉ áp dụng cho khách chưa có lịch sử đặt phòng).
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={() => void handleConfirmBulkDelete()}>
                <Trash2 />
                {isDeleting ? 'Đang xóa…' : `Xóa ${selectedCount} khách hàng`}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
