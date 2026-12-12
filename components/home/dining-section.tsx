import Link from 'next/link'
import { SectionHeading } from '@/components/home/section-heading'

export function DiningSection() {
  return (
    <section
      id="am-thuc"
      aria-labelledby="dining-title"
      className="scroll-mt-24 bg-ivory-deep px-4 py-24 sm:px-6 lg:px-8"
    >
      <SectionHeading id="dining-title" title="Bữa tối dưới ánh đèn vàng">
        Bữa sáng và bữa tối được phục vụ ngay bên khung cửa nhìn ra sông. Nội dung minh họa, thực
        đơn chính thức sẽ được cập nhật.
      </SectionHeading>
      <div className="mt-10 flex justify-center">
        <Link
          href="#lien-he"
          className="border border-cocoa px-8 py-3 text-base tracking-[0.2em] text-cocoa uppercase transition-colors hover:bg-cocoa hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cocoa"
        >
          Khám phá ẩm thực
        </Link>
      </div>
    </section>
  )
}
