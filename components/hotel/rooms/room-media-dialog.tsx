'use client'

import { Images, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { GALLERY_BY_ROOM_NUMBER, resolveMediaUrl } from '@/lib/home/rooms-catalog'
import { ApiError, uploadHotelImage } from '@/lib/hotel/api'
import { ROOM_TYPE_LABELS } from '@/lib/hotel/constants'
import type { Room } from '@/lib/hotel/types'

interface RoomMediaDialogProps {
  room: Room
  onClose: () => void
  onSave: (
    roomId: string,
    payload: { imageUrl: string; galleryUrls: string[]; description: string },
  ) => Promise<Room>
}

const SLOT_LABELS = ['Ảnh bìa chính (Ảnh 1)', 'Ảnh phòng 2', 'Ảnh phòng 3']

export function RoomMediaDialog({ room, onClose, onSave }: RoomMediaDialogProps) {
  const initialSlots = (): [string, string, string] => {
    const list: string[] = []
    if (room.imageUrl) list.push(room.imageUrl)
    for (const u of room.galleryUrls ?? []) {
      if (u && !list.includes(u)) list.push(u)
    }
    return [list[0] ?? '', list[1] ?? '', list[2] ?? '']
  }

  const [slots, setSlots] = useState<[string, string, string]>(initialSlots)
  const [description, setDescription] = useState(room.description ?? '')
  const [uploadingSlot, setUploadingSlot] = useState<number | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRefs = [
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
    useRef<HTMLInputElement | null>(null),
  ]

  const fallbackGallery = GALLERY_BY_ROOM_NUMBER[room.number] ?? []

  function updateSlot(index: number, value: string) {
    setSlots((prev) => {
      const next = [...prev] as [string, string, string]
      next[index] = value
      return next
    })
  }

  async function handleFileSelect(index: number, event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError(null)
    setUploadingSlot(index)
    try {
      const url = await uploadHotelImage(file)
      updateSlot(index, url)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Tải ảnh thất bại.')
    } finally {
      setUploadingSlot(null)
    }
  }

  async function handleSave() {
    setError(null)
    setIsSaving(true)
    const cleaned = slots.map((s) => s.trim()).filter(Boolean)
    try {
      await onSave(room.id, {
        imageUrl: cleaned[0] ?? '',
        galleryUrls: cleaned,
        description: description.trim(),
      })
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể lưu ảnh phòng.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSaving && uploadingSlot === null) onClose() }}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Images className="size-5 text-primary" />
            Ảnh & mô tả Phòng {room.number} — {ROOM_TYPE_LABELS[room.type]}
          </DialogTitle>
          <DialogDescription>
            Cập nhật tối đa 3 ảnh và phần mô tả / ghi chú hiển thị cho phòng trên trang chủ và mục Phòng nghỉ.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[68vh] space-y-4 overflow-y-auto py-1 pr-1">
          <div className="space-y-1.5">
            <Label htmlFor="room-public-description" className="text-xs font-semibold">
              Mô tả / Ghi chú phòng (hiển thị trên website)
            </Label>
            <textarea
              id="room-public-description"
              rows={3}
              maxLength={1000}
              disabled={isSaving}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ví dụ: 2 giường đôi lớn, cửa sổ thoáng nhìn ra sông Hàn, phù hợp gia đình 4 người..."
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
            />
          </div>
          {SLOT_LABELS.map((label, idx) => {
            const value = slots[idx]
            const preview = resolveMediaUrl(value) || fallbackGallery[idx] || ''
            const isUploading = uploadingSlot === idx
            return (
              <div key={label} className="flex flex-col gap-3 rounded-xl border bg-muted/20 p-3 sm:flex-row sm:items-center">
                <div className="relative h-20 w-32 shrink-0 overflow-hidden rounded-lg border bg-muted">
                  {preview ? (
                    <img src={preview} alt={`${label} phòng ${room.number}`} className="size-full object-cover" />
                  ) : (
                    <div className="flex size-full items-center justify-center text-xs text-muted-foreground">Chưa có ảnh</div>
                  )}
                  {!value && preview && (
                    <span className="absolute right-1 bottom-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                      Mặc định
                    </span>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <Label htmlFor={`room-slot-${idx}`} className="text-xs font-semibold">
                    {label}
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id={`room-slot-${idx}`}
                      value={value}
                      disabled={isUploading || isSaving}
                      onChange={(e) => updateSlot(idx, e.target.value)}
                      placeholder="https://... hoặc tải ảnh từ máy"
                      className="h-9 text-sm"
                    />
                    <input
                      ref={fileRefs[idx]}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => void handleFileSelect(idx, e)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isUploading || isSaving}
                      onClick={() => fileRefs[idx].current?.click()}
                    >
                      <Upload className="size-3.5" />
                      {isUploading ? 'Đang tải…' : 'Tải lên'}
                    </Button>
                    {value && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Xóa ${label}`}
                        disabled={isUploading || isSaving}
                        onClick={() => updateSlot(idx, '')}
                      >
                        <X className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving || uploadingSlot !== null} onClick={onClose}>
            Hủy
          </Button>
          <Button type="button" disabled={isSaving || uploadingSlot !== null} onClick={() => void handleSave()}>
            {isSaving ? 'Đang lưu…' : 'Lưu ảnh phòng'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
