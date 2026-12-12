import Link from 'next/link'
import { ArrowLeft, ShieldCheck, UserRound } from 'lucide-react'
import { LoginForm } from '@/components/hotel/login-form'

const LOGIN_BG_IMAGE =
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1400&q=85'

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh bg-[#F3F7FD] lg:grid-cols-[1.1fr_0.9fr]">
      {/* Left editorial brand panel inspired by tunahomestay.com */}
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#102A5C] p-12 text-white lg:flex">
        <img
          src={LOGIN_BG_IMAGE}
          alt="Không gian Khách sạn Sông Hàn"
          className="absolute inset-0 size-full object-cover opacity-35"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-[#102A5C] via-[#102A5C]/75 to-[#102A5C]/55"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div>
            <p className="font-serif text-2xl font-semibold text-white">Khách sạn Sông Hàn</p>
            <p className="mt-0.5 text-[11px] font-semibold tracking-[0.26em] text-[#F7B296] uppercase">
              Đà Nẵng · Riverside Stay
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/25 bg-black/25 px-4 py-2 text-xs font-semibold tracking-wide text-white/90 uppercase backdrop-blur-xs transition-colors hover:border-[#EB5F28] hover:text-[#F7B296]"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Về trang chủ
          </Link>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-semibold tracking-[0.26em] text-white/80 uppercase">
            HỆ THỐNG NỘI BỘ
          </p>
          <div aria-hidden className="mt-3 h-[2px] w-10 bg-[#EB5F28]" />

          <h1 className="mt-5 text-4xl leading-[1.1] uppercase xl:text-5xl">
            <span className="block font-sans font-bold text-white">CỔNG QUẢN LÝ</span>
            <span className="mt-1 inline-block font-serif font-medium italic text-[#F7B296]">
              VẬN HÀNH KHÁCH SẠN.
              <svg
                aria-hidden
                viewBox="0 0 320 12"
                fill="none"
                className="mt-1 h-2.5 w-full max-w-[280px]"
                preserveAspectRatio="none"
              >
                <path
                  d="M2 9C85 2 220 2 318 8"
                  stroke="#EB5F28"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </h1>

          <p className="mt-5 font-sans text-sm leading-relaxed text-white/80">
            Theo dõi tình trạng 8 phòng nghỉ theo thời gian thực, xác nhận tiền cọc 50% từ đặt phòng
            website, quản lý check-in/check-out và báo cáo doanh thu.
          </p>

          <div className="mt-8 grid grid-cols-2 gap-3">
            <div className="rounded-[10px] border border-white/10 bg-white/[0.05] p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-[#F7B296]">
                <ShieldCheck className="size-4" aria-hidden />
                <span className="text-xs font-semibold tracking-wider uppercase">Quản trị viên</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                Quản lý phòng, giá, tài khoản nhân viên, báo cáo doanh thu và toàn bộ đặt phòng.
              </p>
            </div>
            <div className="rounded-[10px] border border-white/10 bg-white/[0.05] p-4 backdrop-blur-xs">
              <div className="flex items-center gap-2 text-[#F7B296]">
                <UserRound className="size-4" aria-hidden />
                <span className="text-xs font-semibold tracking-wider uppercase">Lễ tân</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-white/75">
                Tiếp nhận đặt phòng, đối chiếu tiền cọc, check-in/check-out và quản lý khách hàng.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-white/50">
          © {new Date().getFullYear()} Khách sạn Sông Hàn · React/Next.js · Python Flask · MySQL
        </p>
      </section>

      {/* Right login form panel */}
      <section className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="mb-6 flex w-full max-w-sm items-center justify-between lg:hidden">
          <span className="font-serif text-xl font-semibold text-[#102A5C]">Khách sạn Sông Hàn</span>
          <Link href="/" className="text-xs font-semibold text-[#EB5F28] uppercase hover:underline">
            ← Trang chủ
          </Link>
        </div>
        <LoginForm />
      </section>
    </main>
  )
}
