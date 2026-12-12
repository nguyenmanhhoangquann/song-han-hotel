import { SectionHeading } from '@/components/home/section-heading'
import { guestReviews } from '@/lib/home/content'

export function ReviewsSection() {
  return (
    <section aria-labelledby="reviews-title" className="bg-card py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <SectionHeading id="reviews-title" title="Cảm nhận của khách">
          Nội dung đánh giá dưới đây là minh họa, chưa phải phản hồi thật từ khách.
        </SectionHeading>

        <ul className="mt-14 grid gap-10 md:grid-cols-3">
          {guestReviews.map((review) => (
            <li key={review.id}>
              <figure className="flex h-full flex-col items-center gap-5 border-t border-stone-line pt-8 text-center text-cocoa">
                <blockquote className="text-2xl leading-snug text-pretty italic">
                  <p>“{review.quote}”</p>
                </blockquote>
                <figcaption className="mt-auto text-base tracking-[0.15em] text-honey uppercase">
                  {review.guestLabel}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
