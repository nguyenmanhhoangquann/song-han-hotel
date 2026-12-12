import type { ReactNode } from 'react'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <div className="relative overflow-hidden rounded-[18px] bg-gradient-to-r from-[#102A5C] via-[#153572] to-[#1B428A] px-6 py-5 text-white shadow-sm">
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span aria-hidden className="h-[2px] w-6 bg-[#EB5F28]" />
            <p className="text-[11px] font-semibold tracking-[0.24em] text-[#FFD1BC] uppercase">
              Khách sạn Sông Hàn · Vận hành
            </p>
          </div>
          <h1 className="mt-1.5 font-serif text-2xl font-bold tracking-tight text-white md:text-[32px]">
            {title}
          </h1>
          {description && <p className="mt-1 text-sm text-white/80 md:text-[15px]">{description}</p>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  )
}
