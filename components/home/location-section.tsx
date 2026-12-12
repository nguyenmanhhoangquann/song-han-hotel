import Link from 'next/link'
import { Mail, MapPin, Phone } from 'lucide-react'
import { BrushImage } from '@/components/home/brush-image'
import { homeImages } from '@/lib/home/content'

const contactDetails = [
  { icon: MapPin, label: 'Địa chỉ', value: '[Địa chỉ khách sạn, Đà Nẵng]' },
  { icon: Phone, label: 'Điện thoại', value: '[Số điện thoại]' },
  { icon: Mail, label: 'Email', value: '[Email liên hệ]' },
] as const

export function LocationSection() {
  return (
    <section
      id="lien-he"
      aria-labelledby="location-title"
      className="scroll-mt-24 bg-cocoa py-24 text-ivory"
    >
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 md:grid-cols-2 md:items-center lg:px-8">
        <BrushImage
          src={homeImages.riverRoom}
          alt="Sông Hàn và những cây cầu lên đèn lúc hoàng hôn, nhìn qua cửa kính phòng nghỉ"
          sizes="(min-width: 768px) 45vw, 100vw"
          variant={2}
          objectPosition="18% 50%"
          className="aspect-[4/5]"
        />

        <div>
          <h2
            id="location-title"
            className="font-serif text-4xl leading-tight text-balance text-honey-light sm:text-5xl"
          >
            Ghé thăm chúng tôi tại Đà Nẵng
          </h2>
          <p className="mt-6 text-xl leading-relaxed text-pretty">
            Khách sạn nằm ngay bên bờ sông Hàn. Thông tin liên hệ dưới đây là chỗ giữ sẵn, sẽ được
            thay bằng dữ liệu chính thức.
          </p>

          <dl className="mt-10 grid gap-6">
            {contactDetails.map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex gap-4">
                <Icon aria-hidden className="mt-1 size-5 shrink-0 text-honey-light" />
                <div>
                  <dt className="text-base tracking-[0.15em] text-honey-light uppercase">{label}</dt>
                  <dd className="text-xl">{value}</dd>
                </div>
              </div>
            ))}
          </dl>

          <Link
            href="#dat-phong"
            className="mt-10 inline-block border border-honey-light px-8 py-3 text-base tracking-[0.2em] uppercase transition-colors hover:bg-honey-light hover:text-cocoa-deep focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ivory"
          >
            Liên hệ đặt phòng
          </Link>
        </div>
      </div>
    </section>
  )
}
