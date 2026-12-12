'use client'

import Link from 'next/link'
import { useRef, useState, type KeyboardEvent } from 'react'
import { BrushImage } from '@/components/home/brush-image'
import { SectionHeading } from '@/components/home/section-heading'
import { offers } from '@/lib/home/content'
import { cn } from '@/lib/utils'

export function OffersSection() {
  const [activeIndex, setActiveIndex] = useState(0)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])
  const activeOffer = offers[activeIndex]

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0
    if (step === 0) return
    event.preventDefault()
    const nextIndex = (activeIndex + step + offers.length) % offers.length
    setActiveIndex(nextIndex)
    tabRefs.current[nextIndex]?.focus()
  }

  return (
    <section id="uu-dai" aria-labelledby="offers-title" className="scroll-mt-24 bg-card py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="offers-title" title="Ưu đãi">
          Những gói ưu đãi được chuẩn bị riêng cho từng kiểu kỳ nghỉ, từ một buổi tối lãng mạn đến
          một ngày thư thái ở spa. Nội dung ưu đãi dưới đây mang tính minh họa.
        </SectionHeading>

        <div
          role="tablist"
          aria-label="Loại ưu đãi"
          onKeyDown={handleKeyDown}
          className="mt-12 flex flex-wrap justify-center gap-0.5"
        >
          {offers.map((offer, index) => {
            const isActive = index === activeIndex
            return (
              <button
                key={offer.id}
                ref={(node) => {
                  tabRefs.current[index] = node
                }}
                type="button"
                role="tab"
                id={`offer-tab-${offer.id}`}
                aria-selected={isActive}
                aria-controls="offer-panel"
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'px-7 py-4 text-base tracking-[0.15em] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cocoa',
                  isActive ? 'bg-cocoa text-ivory' : 'bg-ivory-deep text-cocoa hover:bg-stone-line',
                )}
              >
                {offer.tab}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id="offer-panel"
          aria-labelledby={`offer-tab-${activeOffer.id}`}
          tabIndex={0}
          className="mt-14 grid gap-12 focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-cocoa md:grid-cols-2 md:items-center"
        >
          <BrushImage
            key={activeOffer.id}
            src={activeOffer.image}
            alt={activeOffer.imageAlt}
            sizes="(min-width: 768px) 45vw, 100vw"
            variant={1}
            className="aspect-[4/3] motion-safe:animate-in motion-safe:fade-in motion-safe:duration-500"
          />

          <div className="text-cocoa">
            <h3 className="text-2xl tracking-[0.15em] text-honey uppercase">{activeOffer.title}</h3>
            <p className="mt-4 text-xl leading-relaxed text-pretty">{activeOffer.description}</p>
            <ul className="mt-6 divide-y divide-stone-line border-y border-stone-line text-lg">
              {activeOffer.inclusions.map((inclusion) => (
                <li key={inclusion} className="py-3">
                  {inclusion}
                </li>
              ))}
            </ul>
            <Link
              href="#dat-phong"
              className="mt-8 inline-block border border-cocoa px-8 py-3 text-base tracking-[0.2em] uppercase transition-colors hover:bg-cocoa hover:text-ivory focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cocoa"
            >
              Đặt ưu đãi
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
