import Link from 'next/link'
import { ShieldAlert } from 'lucide-react'
import { EmptyState } from '@/components/hotel/data-states'
import { Card } from '@/components/ui/card'
import { buttonVariants } from '@/components/ui/button'

export function AccessDenied() {
  return (
    <Card className="gap-0 py-0">
      <EmptyState
        icon={ShieldAlert}
        title="Bạn không có quyền truy cập"
        description="Chức năng này chỉ dành cho quản trị viên."
        action={
          <Link href="/bookings" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            Đến trang Đặt phòng
          </Link>
        }
      />
    </Card>
  )
}
