import type { Metadata } from 'next'
import { AllRoomsCatalog } from '@/components/home/all-rooms-catalog'
import { SiteFooter } from '@/components/home/site-footer'
import { SiteHeader } from '@/components/home/site-header'

export const metadata: Metadata = {
  title: 'Tất cả phòng nghỉ | Khách sạn Sông Hàn',
  description: 'Danh sách đầy đủ 8 phòng nghỉ Standard, Deluxe và Family tại Khách sạn Sông Hàn Đà Nẵng.',
}

export default function PhongPage() {
  return (
    <div className="min-h-dvh bg-[#F3F7FD] font-sans text-[#102A5C]">
      <SiteHeader />
      <main>
        <AllRoomsCatalog />
      </main>
      <SiteFooter />
    </div>
  )
}
