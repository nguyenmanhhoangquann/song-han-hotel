'use client'

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { REVENUE_RANGE_OPTIONS, type RevenueRange } from '@/lib/hotel/analytics'
import { formatVND } from '@/lib/hotel/format'
import type { DashboardRevenuePoint } from '@/lib/hotel/types'

const chartConfig = {
  revenue: { label: 'Doanh thu', color: 'var(--chart-1)' },
} satisfies ChartConfig

interface RevenueChartCardProps {
  points: DashboardRevenuePoint[]
  total: number
  range: RevenueRange
  onRangeChange: (range: RevenueRange) => void
}

export function RevenueChartCard({ points, total, range, onRangeChange }: RevenueChartCardProps) {
  const rangeLabel = REVENUE_RANGE_OPTIONS.find((option) => option.value === range)?.label ?? ''

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle>Doanh thu theo ngày</CardTitle>
        <CardDescription>
          Tổng {formatVND(total)} · {rangeLabel}
        </CardDescription>
        <CardAction>
          <Select items={REVENUE_RANGE_OPTIONS} value={range} onValueChange={(value) => onRangeChange(value as RevenueRange)}>
            <SelectTrigger size="sm" aria-label="Chọn khoảng thời gian doanh thu">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {REVENUE_RANGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-64 w-full">
          <BarChart data={points} margin={{ left: 0, right: 8, top: 8 }}>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} interval="preserveStartEnd" minTickGap={16} />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={56}
              tickFormatter={(value: number) => `${Math.round(value / 1_000_000)} tr`}
            />
            <ChartTooltip
              cursor={{ fill: 'var(--muted)' }}
              content={<ChartTooltipContent formatter={(value) => formatVND(Number(value))} />}
            />
            <Bar dataKey="revenue" fill="var(--color-revenue)" radius={[4, 4, 0, 0]} maxBarSize={28} />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
