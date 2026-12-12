import type { LucideIcon } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'

interface KpiCardProps {
  label: string
  value: string
  hint: string
  icon: LucideIcon
}

export function KpiCard({ label, value, hint, icon: Icon }: KpiCardProps) {
  return (
    <Card className="group relative gap-3 overflow-hidden rounded-[18px] border-[#D5E0F2] bg-white py-5 shadow-[0_8px_28px_-14px_rgba(16,42,92,0.16)] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#EB5F28]/40 hover:shadow-[0_14px_34px_-14px_rgba(16,42,92,0.22)]">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-10 -right-10 size-28 rounded-full bg-[#EB5F28]/[0.07] transition-transform duration-300 group-hover:scale-125"
      />
      <CardContent className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[12px] font-semibold tracking-[0.14em] text-[#526588] uppercase">{label}</p>
          <p className="mt-2 font-serif text-3xl font-bold tracking-tight text-[#102A5C] tabular-nums md:text-[32px]">
            {value}
          </p>
          <p className="mt-2 inline-flex rounded-full bg-[#EAF1FB] px-2.5 py-0.5 text-xs font-medium text-[#334668]">
            {hint}
          </p>
        </div>
        <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-gradient-to-br from-[#EB5F28] to-[#f48253] text-white shadow-[0_6px_16px_-4px_rgba(235,95,40,0.55)]">
          <Icon className="size-5" aria-hidden />
        </span>
      </CardContent>
    </Card>
  )
}
