'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useSWRConfig } from 'swr'
import { apiRequest, clearAuthToken, getAuthToken } from '@/lib/hotel/api'
import type { StaffUser } from '@/lib/hotel/types'

interface AuthContextValue {
  user: StaffUser | null
  isLoading: boolean
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter()
  const { mutate } = useSWRConfig()
  const [user, setUser] = useState<StaffUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async () => {
    const token = getAuthToken()
    if (!token) {
      setUser(null)
      setIsLoading(false)
      router.replace('/login')
      return
    }

    try {
      const data = await apiRequest<{ user: StaffUser }>('/api/auth/me')
      if (data.user.role === 'customer') {
        setUser(null)
        router.replace('/')
        return
      }
      setUser(data.user)
    } catch {
      clearAuthToken()
      setUser(null)
      router.replace('/login')
    } finally {
      setIsLoading(false)
    }
  }, [router])

  useEffect(() => {
    void refreshUser()
  }, [refreshUser])

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' })
    } catch {
      // Ignore network errors during logout; local token will still be cleared.
    } finally {
      clearAuthToken()
      setUser(null)
      await mutate(() => true, undefined, { revalidate: false })
      router.replace('/login')
    }
  }, [mutate, router])

  return (
    <AuthContext.Provider value={{ user, isLoading, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
