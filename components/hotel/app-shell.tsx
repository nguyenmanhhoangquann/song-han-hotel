'use client'

import { useState, type ReactNode } from 'react'
import { SWRConfig } from 'swr'
import { AppSidebar } from '@/components/hotel/app-sidebar'
import { TopBar } from '@/components/hotel/top-bar'
import { Skeleton } from '@/components/ui/skeleton'
import { AuthProvider, useAuth } from '@/lib/hotel/auth'
import { hotelSwrConfig } from '@/lib/hotel/store'
import { cn } from '@/lib/utils'

function AppShellContent({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth()
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)

  if (isLoading || !user) {
    return (
      <div className="flex min-h-dvh bg-background p-4 md:p-6">
        <div className="w-full space-y-4">
          <Skeleton className="h-10 w-56" />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-dvh bg-[#F3F7FD]">
      <aside
        className={cn(
          'sticky top-0 hidden h-dvh shrink-0 p-3 pr-0 lg:block',
          isSidebarCollapsed ? 'w-[84px]' : 'w-[264px]',
        )}
      >
        <div className="h-full overflow-hidden rounded-[20px] shadow-md ring-1 ring-[#1E4287]/40">
          <AppSidebar collapsed={isSidebarCollapsed} onToggleCollapsed={() => setIsSidebarCollapsed((value) => !value)} />
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col bg-[#F3F7FD]">
        <TopBar />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-5 pb-8 md:px-6 lg:px-7">{children}</main>
      </div>
    </div>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <SWRConfig value={hotelSwrConfig}>
      <AuthProvider>
        <AppShellContent>{children}</AppShellContent>
      </AuthProvider>
    </SWRConfig>
  )
}
