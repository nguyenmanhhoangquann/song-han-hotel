import { OrnamentDivider, SectionHeading } from '@/components/home/section-heading'

export function IntroSection() {
  return (
    <section id="gioi-thieu" aria-labelledby="intro-title" className="scroll-mt-24 bg-card">
      <svg
        aria-hidden
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="block h-16 w-full text-cocoa md:h-28"
      >
        <path
          fill="currentColor"
          d="M0 0h1440v6C1180 34 900 68 660 58 540 53 510 10 410 8 260 5 110 62 0 120Z"
        />
      </svg>

      <div className="px-4 pt-16 pb-24 sm:px-6 lg:px-8">
        <SectionHeading id="intro-title" title="Khách sạn bên dòng sông Hàn, Đà Nẵng">
          Khách sạn được thiết kế để mỗi buổi sáng bắt đầu bằng gió sông và mỗi buổi tối kết thúc
          dưới ánh đèn vàng. Từ phòng nghỉ nhìn ra những cây cầu của thành phố đến hồ bơi, khu spa
          và các buổi sinh hoạt văn hóa, mọi thứ đều dành cho một kỳ nghỉ chậm rãi. Nội dung giới
          thiệu này mang tính minh họa.
        </SectionHeading>
        <OrnamentDivider className="mt-12" />
      </div>
    </section>
  )
}
