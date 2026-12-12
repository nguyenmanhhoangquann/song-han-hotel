import type { StaffRole } from '@/lib/hotel/types'

export type Permission = 'dashboard:view' | 'rooms:manage' | 'users:manage'

const ROLE_PERMISSIONS: Record<StaffRole, readonly Permission[]> = {
  admin: ['dashboard:view', 'rooms:manage', 'users:manage'],
  staff: [],
  customer: [],
}

export function hasPermission(role: StaffRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission)
}
