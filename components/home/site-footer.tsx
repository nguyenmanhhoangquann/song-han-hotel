import Link from 'next/link'
import { Clock, MapPin, Phone } from 'lucide-react'

export function SiteFooter() {
  const currentYear = new Date().getFullYear()

  return (
    <footer id="lien-he" className="bg-[#102A5C] text-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-sm font-semibold tracking-[0.24em] text-[#EB5F28] uppercase">
            Liên hệ
          </p>
          <h2 className="mt-2 font-serif text-4xl font-bold text-white uppercase">
            Khách sạn Sông Hàn
          </h2>
          <p className="mt-2 font-sans text-base text-white/75">
            Hỗ trợ đặt phòng trực tiếp và tiếp đón khách 24/7 tại trung tâm Đà Nẵng.
          </p>
        </div>

        <div className="mt-12 grid gap-8 border-t border-white/10 pt-12 md:grid-cols-3">
          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="flex size-10 items-center justify-center rounded-full bg-[#EB5F28]/15 text-[#EB5F28]">
              <Phone aria-hidden className="size-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-semibold text-white">
              Điện thoại &amp; Email
            </h3>
            <p className="mt-2 font-sans text-sm text-white/75">Hotline: 0236 3888 999</p>
            <p className="mt-1 font-sans text-sm text-[#F7B296]">contact@songhanhotel.vn</p>
          </div>

          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="flex size-10 items-center justify-center rounded-full bg-[#EB5F28]/15 text-[#EB5F28]">
              <MapPin aria-hidden className="size-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-semibold text-white">Địa chỉ</h3>
            <p className="mt-2 font-sans text-sm text-white/75">
              120 Bạch Đằng, Quận Hải Châu, TP. Đà Nẵng
            </p>
            <p className="mt-1 font-sans text-xs text-white/55">Cách cầu Rồng 5 phút đi bộ</p>
          </div>

          <div className="flex flex-col items-center text-center md:items-start md:text-left">
            <div className="flex size-10 items-center justify-center rounded-full bg-[#EB5F28]/15 text-[#EB5F28]">
              <Clock aria-hidden className="size-5" />
            </div>
            <h3 className="mt-4 font-serif text-lg font-semibold text-white">
              Giờ nhận &amp; trả phòng
            </h3>
            <p className="mt-2 font-sans text-sm text-white/75">Nhận phòng: từ 14:00</p>
            <p className="mt-1 font-sans text-sm text-white/75">Trả phòng: trước 12:00</p>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-8 text-sm text-white/60 sm:flex-row">
          <p>© {currentYear} Khách sạn Sông Hàn. Đồ án quản lý đặt phòng khách sạn.</p>
          <div className="flex items-center gap-6">
            <a href="#explore-rooms" className="transition-colors hover:text-[#EB5F28]">
              Khám phá phòng
            </a>
            <Link href="/login" className="font-medium text-[#F7B296] hover:text-[#EB5F28]">
              Đăng nhập nhân viên
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
