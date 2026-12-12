import { BrushImage } from '@/components/home/brush-image'
import { SectionHeading } from '@/components/home/section-heading'
import { experiences } from '@/lib/home/content'

const BRUSH_VARIANTS = [0, 1, 2] as const

export function ExperiencesSection() {
  return (
    <section
      id="trai-nghiem"
      aria-labelledby="experiences-title"
      className="scroll-mt-24 bg-cocoa py-24 text-ivory"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="experiences-title" title="Trải nghiệm" tone="dark">
          Thả mình bên hồ bơi rợp bóng dừa, tìm lại sự cân bằng trong khu spa yên tĩnh, hay hòa vào
          một buổi chiều văn hóa cùng người dân địa phương. Mỗi trải nghiệm là một nhịp nghỉ khác
          nhau trong cùng một kỳ lưu trú.
        </SectionHeading>

        <ul className="mt-16 grid gap-12 md:grid-cols-3 md:gap-8">
          {experiences.map((experience, index) => (
            <li key={experience.id} className="flex flex-col items-center text-center">
              <BrushImage
                src={experience.image}
                alt={experience.imageAlt}
                sizes="(min-width: 768px) 30vw, 100vw"
                variant={BRUSH_VARIANTS[index % BRUSH_VARIANTS.length]}
                className="aspect-[7/8] w-full max-w-sm"
              />
              <h3 className="mt-8 text-xl tracking-[0.15em] text-honey-light uppercase">
                {experience.title}
              </h3>
              <p className="mt-2 text-lg">{experience.tagline}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
