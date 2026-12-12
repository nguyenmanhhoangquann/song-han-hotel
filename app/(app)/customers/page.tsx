import type { Metadata } from 'next'
import { CustomersView } from '@/components/hotel/customers/customers-view'

export const metadata: Metadata = {
  title: 'Khách hàng',
}

export default function CustomersPage() {
  return <CustomersView />
}
