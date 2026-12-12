import Link from 'next/link'
import { Suspense } from 'react'
import { ArrowLeft } from 'lucide-react'
import { RegisterForm } from '@/components/hotel/register-form'

const REGISTER_BG_IMAGE =
  'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1400&q=85'

export default function RegisterPage() {
  return (
    <main className="grid min-h-dvh bg-[#F3F7FD] lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden flex-col justify-between overflow-hidden bg-[#102A5C] p-12 text-white lg:flex">
        <img
          src={REGISTER_BG_IMAGE}
          alt="Không gian phòng Khách sạn Sông Hàn"
          className="absolute inset-0 size-full object-cover opacity-35"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-gradient-to-t from-[#102A5C] via-[#102A5C]/75 to-[#102A5C]/55"
        />

        <div className="relative z-10 flex items-center justify-between">
          <div>
            <p className="font-serif text-2xl font-bold text-white">Khách sạn Sông Hàn</p>
            <p className="mt-0.5 text-xs font-semibold tracking-[0.26em] text-[#F7B296] uppercase">
              Đà Nẵng · Riverside Stay
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[10px] border border-white/25 bg-black/25 px-4 py-2 text-xs font-semibold tracking-wide text-white/90 uppercase transition-colors hover:border-[#EB5F28] hover:text-[#F7B296]"
          >
            <ArrowLeft className="size-3.5" aria-hidden />
            Về trang chủ
          </Link>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="text-xs font-semibold tracking-[0.26em] text-white/80 uppercase">
            THÀNH VIÊN SÔNG HÀN
          </p>
          <div aria-hidden className="mt-3 h-[3px] w-12 bg-[#EB5F28]" />
          <h1 className="mt-5 text-4xl leading-[1.1] uppercase xl:text-5xl">
            <span className="block font-sans font-bold text-white">ĐĂNG KÝ NHANH</span>
            <span className="mt-1 inline-block font-serif font-semibold italic text-[#F7B296]">
              ĐỂ ĐẶT PHÒNG NGAY.
            </span>
          </h1>
          <p className="mt-5 font-sans text-base leading-relaxed text-white/85">
            Tạo tài khoản trong 30 giây để chọn phòng nghỉ bên dòng sông Hàn, nhận mã đặt cọc 50% và
            được lễ tân hỗ trợ xác nhận nhanh chóng.
          </p>
        </div>

        <p className="relative z-10 text-xs text-white/50">
          © {new Date().getFullYear()} Khách sạn Sông Hàn · Đà Nẵng
        </p>
      </section>

      <section className="flex flex-col items-center justify-center p-6 sm:p-10">
        <div className="mb-6 flex w-full max-w-md items-center justify-between lg:hidden">
          <span className="font-serif text-xl font-bold text-[#102A5C]">Khách sạn Sông Hàn</span>
          <Link href="/" className="text-xs font-semibold text-[#EB5F28] uppercase hover:underline">
            ← Trang chủ
          </Link>
        </div>
        <Suspense fallback={<div className="text-sm text-[#526588]">Đang tải…</div>}>
          <RegisterForm />
        </Suspense>
      </section>
    </main>
  )
}
