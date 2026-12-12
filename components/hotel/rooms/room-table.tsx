import { ImageIcon, Pencil, Trash2 } from 'lucide-react'
import { RoomStatusBadge } from '@/components/hotel/status-badges'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { GALLERY_BY_ROOM_NUMBER, resolveMediaUrl } from '@/lib/home/rooms-catalog'
import { ROOM_TYPE_LABELS } from '@/lib/hotel/constants'
import { formatVND } from '@/lib/hotel/format'
import type { Room } from '@/lib/hotel/types'

interface RoomTableProps {
  rooms: Room[]
  canEdit: boolean
  canEditMedia: boolean
  onEdit: (room: Room) => void
  onEditMedia: (room: Room) => void
  onDelete: (room: Room) => void
}

export function RoomTable({ rooms, canEdit, canEditMedia, onEdit, onEditMedia, onDelete }: RoomTableProps) {
  const showActions = canEdit || canEditMedia

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Phòng</TableHead>
          <TableHead>Tầng</TableHead>
          <TableHead>Loại phòng</TableHead>
          <TableHead>Sức chứa</TableHead>
          <TableHead className="text-right">Giá / đêm</TableHead>
          <TableHead>Trạng thái</TableHead>
          {showActions && (
            <TableHead className="w-32 text-right">
              <span className="sr-only">Thao tác</span>
            </TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rooms.map((room) => {
          const thumb =
            resolveMediaUrl(room.imageUrl) ||
            resolveMediaUrl(room.galleryUrls?.[0]) ||
            GALLERY_BY_ROOM_NUMBER[room.number]?.[0] ||
            ''

          return (
            <TableRow key={room.id}>
              <TableCell className="font-semibold">
                <div className="flex items-center gap-2.5">
                  {thumb && (
                    <img
                      src={thumb}
                      alt={`Ảnh phòng ${room.number}`}
                      className="h-9 w-12 shrink-0 rounded-md border object-cover"
                    />
                  )}
                  <span>{room.number}</span>
                </div>
              </TableCell>
              <TableCell>{room.floor}</TableCell>
              <TableCell>{ROOM_TYPE_LABELS[room.type]}</TableCell>
              <TableCell>{room.capacity} khách</TableCell>
              <TableCell className="text-right tabular-nums">{formatVND(room.pricePerNight)}</TableCell>
              <TableCell>
                <RoomStatusBadge status={room.status} />
              </TableCell>
              {showActions && (
                <TableCell>
                  <div className="flex justify-end gap-1">
                    {canEditMedia && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        title={`Cập nhật ảnh & mô tả phòng ${room.number}`}
                        aria-label={`Cập nhật ảnh & mô tả phòng ${room.number}`}
                        onClick={() => onEditMedia(room)}
                      >
                        <ImageIcon />
                      </Button>
                    )}
                    {canEdit && (
                      <>
                        <Button variant="ghost" size="icon-sm" aria-label={`Sửa phòng ${room.number}`} onClick={() => onEdit(room)}>
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                          aria-label={`Xóa phòng ${room.number}`}
                          onClick={() => onDelete(room)}
                        >
                          <Trash2 />
                        </Button>
                      </>
                    )}
                  </div>
                </TableCell>
              )}
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
