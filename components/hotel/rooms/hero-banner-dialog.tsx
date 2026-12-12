'use client'

import { ImagePlus, RotateCcw, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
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
import { DEFAULT_HERO_IMAGE_URL, resolveMediaUrl } from '@/lib/home/rooms-catalog'
import { ApiError, apiRequest, uploadHotelImage } from '@/lib/hotel/api'
import type { SiteSettings } from '@/lib/hotel/types'

interface HeroBannerDialogProps {
  onClose: () => void
  onSaved?: (heroImageUrl: string) => void
}

export function HeroBannerDialog({ onClose, onSaved }: HeroBannerDialogProps) {
  const [heroUrl, setHeroUrl] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isUploading, setIsUploading] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    let active = true
    apiRequest<SiteSettings>('/api/settings/site')
      .then((res) => {
        if (active) setHeroUrl(res.heroImageUrl || '')
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Không tải được ảnh bìa hiện tại.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  async function handleFileChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setError(null)
    setIsUploading(true)
    try {
      const uploadedUrl = await uploadHotelImage(file)
      setHeroUrl(uploadedUrl)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Tải ảnh lên thất bại.')
    } finally {
      setIsUploading(false)
    }
  }

  async function handleSave() {
    setError(null)
    setIsSaving(true)
    try {
      const res = await apiRequest<SiteSettings>('/api/settings/site', {
        method: 'PUT',
        body: JSON.stringify({ heroImageUrl: heroUrl.trim() }),
      })
      onSaved?.(res.heroImageUrl)
      onClose()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Không thể lưu ảnh bìa.')
    } finally {
      setIsSaving(false)
    }
  }

  const previewUrl = resolveMediaUrl(heroUrl) || DEFAULT_HERO_IMAGE_URL

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !isSaving && !isUploading) onClose() }}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImagePlus className="size-5 text-primary" />
            Cập nhật ảnh bìa trang chủ
          </DialogTitle>
          <DialogDescription>
            Ảnh bìa hiển thị ở banner đầu trang chủ. Hỗ trợ tải ảnh trực tiếp từ máy (JPG, PNG, WebP tối đa 6 MB) hoặc dán link ảnh.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border bg-muted">
            <img
              src={previewUrl}
              alt="Xem trước ảnh bìa trang chủ"
              className="size-full object-cover"
            />
            {!heroUrl && (
              <span className="absolute bottom-2 left-2 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                Đang dùng ảnh mặc định
              </span>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="hero-image-url">Đường dẫn ảnh bìa (URL hoặc ảnh vừa tải lên)</Label>
            <div className="flex gap-2">
              <Input
                id="hero-image-url"
                value={heroUrl}
                disabled={isLoading || isUploading || isSaving}
                onChange={(e) => setHeroUrl(e.target.value)}
                placeholder="https://... hoặc bấm Tải ảnh từ máy"
              />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleFileChange}
              />
              <Button
                type="button"
                variant="outline"
                disabled={isLoading || isUploading || isSaving}
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="size-4" />
                {isUploading ? 'Đang tải…' : 'Tải ảnh'}
              </Button>
            </div>
          </div>

          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>

        <DialogFooter className="flex-wrap justify-between gap-2 sm:justify-between">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSaving || isUploading || !heroUrl}
            onClick={() => setHeroUrl('')}
          >
            <RotateCcw className="size-4" />
            Về ảnh mặc định
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" disabled={isSaving || isUploading} onClick={onClose}>
              Hủy
            </Button>
            <Button type="button" disabled={isLoading || isSaving || isUploading} onClick={() => void handleSave()}>
              {isSaving ? 'Đang lưu…' : 'Lưu ảnh bìa'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
