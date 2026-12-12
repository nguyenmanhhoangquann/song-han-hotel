import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type SectionHeadingProps = {
  id: string
  title: string
  children?: ReactNode
  tone?: 'light' | 'dark'
  className?: string
}

export function SectionHeading({ id, title, children, tone = 'light', className }: SectionHeadingProps) {
  return (
    <div className={cn('mx-auto max-w-2xl text-center', className)}>
      <h2
        id={id}
        className={cn(
          'font-serif text-4xl leading-tight text-balance sm:text-5xl',
          tone === 'dark' ? 'text-honey-light' : 'text-honey',
        )}
      >
        {title}
      </h2>
      {children && (
        <p
          className={cn(
            'mt-6 text-xl leading-relaxed text-pretty',
            tone === 'dark' ? 'text-ivory' : 'text-cocoa',
          )}
        >
          {children}
        </p>
      )}
    </div>
  )
}

export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('flex justify-center', className)}>
      {[0, 1, 2, 3].map((ring) => (
        <span
          key={ring}
          className="-mx-0.5 flex size-8 items-center justify-center rounded-full border border-cocoa/50"
        >
          <span className="flex size-5 items-center justify-center rounded-full border border-cocoa/50">
            <span className="size-2.5 rounded-full border border-cocoa/50" />
          </span>
        </span>
      ))}
    </div>
  )
}
