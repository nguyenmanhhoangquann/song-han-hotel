import type { Metadata, Viewport } from 'next'
import { HeroSection } from '@/components/home/hero-section'
import { RoomHighlights } from '@/components/home/room-highlights'
import { SiteFooter } from '@/components/home/site-footer'
import { SiteHeader } from '@/components/home/site-header'

export const metadata: Metadata = {
  title: 'Khách sạn Sông Hàn | Nghỉ dưỡng bên dòng sông Hàn',
  description:
    'Khách sạn Sông Hàn Đà Nẵng — Khám phá 5 hạng phòng tiêu chuẩn và hệ thống quản lý đặt phòng khách sạn.',
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#102A5C',
}

export default function HomePage() {
  return (
    <div className="font-sans">
      <a
        href="#noi-dung"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-[#102A5C]"
      >
        Bỏ qua đến nội dung chính
      </a>
      <SiteHeader />
      <main id="noi-dung" className="bg-[#F3F7FD] text-[#102A5C]">
        <HeroSection />
        <RoomHighlights />
      </main>
      <SiteFooter />
    </div>
  )
}
