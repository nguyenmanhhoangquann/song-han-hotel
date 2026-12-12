'use client'

import { BedDouble, ImagePlus, Plus, RotateCcw, Search, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ErrorState, TableSkeleton } from '@/components/hotel/data-states'
import { PageHeader } from '@/components/hotel/page-header'
import { HeroBannerDialog } from '@/components/hotel/rooms/hero-banner-dialog'
import { RoomFormDialog } from '@/components/hotel/rooms/room-form-dialog'
import { RoomMediaDialog } from '@/components/hotel/rooms/room-media-dialog'
import { RoomTable } from '@/components/hotel/rooms/room-table'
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ApiError } from '@/lib/hotel/api'
import {
  ROOM_STATUS_LABELS,
  ROOM_STATUS_OPTIONS,
  ROOM_TYPE_LABELS,
  ROOM_TYPE_OPTIONS,
} from '@/lib/hotel/constants'
import { useAuth } from '@/lib/hotel/auth'
import { hasPermission } from '@/lib/hotel/permissions'
import { useHotelData, type RoomInput } from '@/lib/hotel/store'
import type { Room, RoomStatus, RoomType } from '@/lib/hotel/types'

const STATUS_FILTER_ITEMS = [{ value: 'all', label: 'Tất cả trạng thái' }, ...ROOM_STATUS_OPTIONS]
const TYPE_FILTER_ITEMS = [{ value: 'all', label: 'Tất cả loại phòng' }, ...ROOM_TYPE_OPTIONS]

export function RoomsView() {
  const { user } = useAuth()
  const { rooms, error, retry, saveRoom, deleteRoom, updateRoomImages } = useHotelData()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<RoomStatus | 'all'>('all')
  const [typeFilter, setTypeFilter] = useState<RoomType | 'all'>('all')
  const [editingRoom, setEditingRoom] = useState<Room | null>(null)
  const [mediaRoom, setMediaRoom] = useState<Room | null>(null)
  const [isHeroDialogOpen, setIsHeroDialogOpen] = useState(false)
  const [deletingRoom, setDeletingRoom] = useState<Room | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [actionSuccess, setActionSuccess] = useState<string | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const canManageRooms = user ? hasPermission(user.role, 'rooms:manage') : false
  const canEditMedia = user ? user.role === 'admin' || user.role === 'staff' : false

  const allRooms = rooms ?? []
  const normalizedQuery = query.trim().toLowerCase()
  const visibleRooms = allRooms.filter((room) => {
    const matchesQuery =
      !normalizedQuery ||
      room.number.includes(normalizedQuery) ||
      ROOM_TYPE_LABELS[room.type].toLowerCase().includes(normalizedQuery)
    const matchesStatus = statusFilter === 'all' || room.status === statusFilter
    const matchesType = typeFilter === 'all' || room.type === typeFilter
    return matchesQuery && matchesStatus && matchesType
  })
  const hasActiveFilters = normalizedQuery !== '' || statusFilter !== 'all' || typeFilter !== 'all'
  const countByStatus = (status: RoomStatus) => allRooms.filter((room) => room.status === status).length

  const description = rooms
    ? `${allRooms.length} phòng · ${countByStatus('available')} ${ROOM_STATUS_LABELS.available.toLowerCase()} · ${countByStatus('occupied')} ${ROOM_STATUS_LABELS.occupied.toLowerCase()} · ${countByStatus('maintenance')} ${ROOM_STATUS_LABELS.maintenance.toLowerCase()}`
    : 'Đang tải dữ liệu phòng'

  function openCreateForm() {
    setEditingRoom(null)
    setIsFormOpen(true)
  }

  function openEditForm(room: Room) {
    setEditingRoom(room)
    setIsFormOpen(true)
  }

  function closeForm() {
    setIsFormOpen(false)
  }

  async function handleSave(input: RoomInput) {
    await saveRoom(input)
    closeForm()
  }

  function resetFilters() {
    setQuery('')
    setStatusFilter('all')
    setTypeFilter('all')
  }

  let content: React.ReactNode
  if (error) {
    content = <ErrorState onRetry={retry} />
  } else if (!rooms) {
    content = <TableSkeleton columns={7} />
  } else if (visibleRooms.length === 0) {
    content = (
      <EmptyState
        icon={BedDouble}
        title="Không có phòng phù hợp"
        description="Thử thay đổi từ khóa hoặc bộ lọc."
        action={
          hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw />
              Xóa bộ lọc
            </Button>
          )
        }
      />
    )
  } else {
    content = (
      <RoomTable
        rooms={visibleRooms}
        canEdit={canManageRooms}
        canEditMedia={canEditMedia}
        onEdit={openEditForm}
        onEditMedia={(room) => {
          setActionError(null)
          setActionSuccess(null)
          setMediaRoom(room)
        }}
        onDelete={(room) => {
          setActionError(null)
          setDeletingRoom(room)
        }}
      />
    )
  }

  async function handleConfirmDeleteRoom() {
    if (!deletingRoom) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await deleteRoom(deletingRoom.id)
      setDeletingRoom(null)
    } catch (err) {
      setActionError(err instanceof ApiError ? err.message : 'Không thể xóa phòng này.')
      setDeletingRoom(null)
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Quản lý phòng"
        description={description}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canEditMedia && (
              <Button
                onClick={() => {
                  setActionError(null)
                  setActionSuccess(null)
                  setIsHeroDialogOpen(true)
                }}
              >
                <ImagePlus />
                Đổi ảnh bìa
              </Button>
            )}
            {canManageRooms && (
              <Button onClick={openCreateForm} disabled={!rooms}>
                <Plus />
                Thêm phòng
              </Button>
            )}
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
        <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center">
          <div className="relative md:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Tìm số phòng hoặc loại phòng"
              aria-label="Tìm số phòng hoặc loại phòng"
              className="pl-8"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 md:ml-auto">
            <Select
              items={STATUS_FILTER_ITEMS}
              value={statusFilter}
              onValueChange={(value) => setStatusFilter(value as RoomStatus | 'all')}
            >
              <SelectTrigger className="w-44" aria-label="Lọc theo trạng thái">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {STATUS_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select items={TYPE_FILTER_ITEMS} value={typeFilter} onValueChange={(value) => setTypeFilter(value as RoomType | 'all')}>
              <SelectTrigger className="w-44" aria-label="Lọc theo loại phòng">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TYPE_FILTER_ITEMS.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={resetFilters}>
                <RotateCcw />
                Xóa lọc
              </Button>
            )}
          </div>
        </div>
        {content}
      </Card>

      {canManageRooms && isFormOpen && <RoomFormDialog room={editingRoom} existingRooms={allRooms} onSave={handleSave} onClose={closeForm} />}

      {canEditMedia && isHeroDialogOpen && (
        <HeroBannerDialog
          onClose={() => setIsHeroDialogOpen(false)}
          onSaved={() => setActionSuccess('Đã cập nhật ảnh bìa trang chủ thành công.')}
        />
      )}

      {canEditMedia && mediaRoom && (
        <RoomMediaDialog
          room={mediaRoom}
          onClose={() => setMediaRoom(null)}
          onSave={async (roomId, payload) => {
            const updated = await updateRoomImages(roomId, payload)
            setActionSuccess(`Đã cập nhật ảnh cho Phòng ${updated.number}.`)
            return updated
          }}
        />
      )}

      {deletingRoom && (
        <AlertDialog open onOpenChange={(open) => { if (!open && !isDeleting) setDeletingRoom(null) }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Xóa phòng {deletingRoom.number}?</AlertDialogTitle>
              <AlertDialogDescription>
                Nếu phòng đã có lịch sử đặt phòng, hệ thống sẽ chặn xóa và bạn có thể chuyển phòng sang
                trạng thái Ngừng kinh doanh.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeleting}>Hủy</AlertDialogCancel>
              <AlertDialogAction variant="destructive" disabled={isDeleting} onClick={() => void handleConfirmDeleteRoom()}>
                <Trash2 />
                {isDeleting ? 'Đang xóa…' : 'Xóa phòng'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  )
}
