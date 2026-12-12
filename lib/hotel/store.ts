'use client'

import useSWR, { useSWRConfig, type SWRConfiguration } from 'swr'
import { apiRequest } from '@/lib/hotel/api'
import type { RevenueRange } from '@/lib/hotel/analytics'
import { useAuth } from '@/lib/hotel/auth'
import type { Booking, BookingStatus, Customer, DashboardData, PaymentMethod, Room, StaffUser } from '@/lib/hotel/types'

export const hotelSwrConfig: SWRConfiguration = {
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: true,
  keepPreviousData: true,
  dedupingInterval: 10000,
  shouldRetryOnError: false,
}

const COLLECTION_KEYS = {
  rooms: '/api/rooms',
  customers: '/api/customers',
  bookings: '/api/bookings',
  users: '/api/users',
} as const

export type RoomInput = Omit<Room, 'id'> & { id?: string }
export type CustomerInput = Omit<Customer, 'id'> & { id?: string }
export type UserInput = Omit<StaffUser, 'id'> & { id?: string; password?: string }
export type BookingDraft = Pick<Booking, 'customerId' | 'roomId' | 'checkIn' | 'checkOut' | 'pricePerNight' | 'status'>

interface Identified {
  id: string
}

function upsert<T extends Identified>(items: T[], item: T): T[] {
  const exists = items.some((existing) => existing.id === item.id)
  return exists ? items.map((existing) => (existing.id === item.id ? item : existing)) : [...items, item]
}

function fetcher<T>(url: string): Promise<T> {
  return apiRequest<T>(url)
}

export function useHotelData() {
  const { user } = useAuth()
  const { mutate } = useSWRConfig()
  const isAuthenticated = Boolean(user)
  const isAdmin = user?.role === 'admin'

  const roomsRequest = useSWR<Room[]>(isAuthenticated ? COLLECTION_KEYS.rooms : null, fetcher)
  const customersRequest = useSWR<Customer[]>(isAuthenticated ? COLLECTION_KEYS.customers : null, fetcher)
  const bookingsRequest = useSWR<Booking[]>(isAuthenticated ? COLLECTION_KEYS.bookings : null, fetcher)
  const usersRequest = useSWR<StaffUser[]>(isAdmin ? COLLECTION_KEYS.users : null, fetcher)

  const requests = isAdmin
    ? [roomsRequest, customersRequest, bookingsRequest, usersRequest]
    : [roomsRequest, customersRequest, bookingsRequest]

  async function saveRoom(input: RoomInput): Promise<Room> {
    const saved = input.id
      ? await apiRequest<Room>(`/api/rooms/${input.id}`, {
          method: 'PUT',
          body: JSON.stringify(input),
        })
      : await apiRequest<Room>('/api/rooms', {
          method: 'POST',
          body: JSON.stringify(input),
        })

    await mutate<Room[]>(
      COLLECTION_KEYS.rooms,
      (current) => upsert(current ?? [], saved).sort((a, b) => a.number.localeCompare(b.number)),
      { revalidate: false },
    )
    return saved
  }

  async function saveCustomer(input: CustomerInput): Promise<Customer> {
    const saved = input.id
      ? await apiRequest<Customer>(`/api/customers/${input.id}`, {
          method: 'PUT',
          body: JSON.stringify(input),
        })
      : await apiRequest<Customer>('/api/customers', {
          method: 'POST',
          body: JSON.stringify(input),
        })

    await mutate<Customer[]>(
      COLLECTION_KEYS.customers,
      (current) => upsert(current ?? [], saved),
      { revalidate: false },
    )
    return saved
  }

  async function saveUser(input: UserInput): Promise<StaffUser> {
    const saved = input.id
      ? await apiRequest<StaffUser>(`/api/users/${input.id}`, {
          method: 'PUT',
          body: JSON.stringify(input),
        })
      : await apiRequest<StaffUser>('/api/users', {
          method: 'POST',
          body: JSON.stringify(input),
        })

    await mutate<StaffUser[]>(
      COLLECTION_KEYS.users,
      (current) => upsert(current ?? [], saved),
      { revalidate: false },
    )
    return saved
  }

  async function createBooking(draft: BookingDraft): Promise<Booking> {
    const created = await apiRequest<Booking>('/api/bookings', {
      method: 'POST',
      body: JSON.stringify(draft),
    })

    await mutate<Booking[]>(
      COLLECTION_KEYS.bookings,
      (current) => [...(current ?? []), created],
      { revalidate: false },
    )
    return created
  }

  async function setBookingStatus(
    booking: Booking,
    status: BookingStatus,
    options?: { payRemaining?: boolean; paymentMethod?: PaymentMethod; note?: string },
  ): Promise<void> {
    const result = await apiRequest<{ booking: Booking; room: Room }>(
      `/api/bookings/${booking.id}/status`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, ...options }),
      },
    )

    await mutate<Booking[]>(
      COLLECTION_KEYS.bookings,
      (current) => (current ?? []).map((item) => (item.id === result.booking.id ? result.booking : item)),
      { revalidate: false },
    )
    await mutate<Room[]>(
      COLLECTION_KEYS.rooms,
      (current) => (current ?? []).map((room) => (room.id === result.room.id ? result.room : room)),
      { revalidate: false },
    )
  }

  async function confirmDeposit(
    bookingId: string,
    payload?: { amount?: number; method?: PaymentMethod; referenceCode?: string; note?: string },
  ): Promise<Booking> {
    const result = await apiRequest<{ booking: Booking }>(`/api/bookings/${bookingId}/confirm-deposit`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    })
    await mutate<Booking[]>(
      COLLECTION_KEYS.bookings,
      (current) => (current ?? []).map((item) => (item.id === result.booking.id ? result.booking : item)),
      { revalidate: false },
    )
    return result.booking
  }

  async function recordPayment(
    bookingId: string,
    payload?: { amount?: number; method?: PaymentMethod; referenceCode?: string; note?: string },
  ): Promise<Booking> {
    const result = await apiRequest<{ booking: Booking }>(`/api/bookings/${bookingId}/payments`, {
      method: 'POST',
      body: JSON.stringify(payload ?? {}),
    })
    await mutate<Booking[]>(
      COLLECTION_KEYS.bookings,
      (current) => (current ?? []).map((item) => (item.id === result.booking.id ? result.booking : item)),
      { revalidate: false },
    )
    return result.booking
  }

  async function deleteBooking(bookingId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(`/api/bookings/${bookingId}`, {
      method: 'DELETE',
    })
    await mutate<Booking[]>(
      COLLECTION_KEYS.bookings,
      (current) => (current ?? []).filter((item) => item.id !== bookingId),
      { revalidate: false },
    )
  }

  async function bulkDeleteBookings(ids: string[]): Promise<{ deletedIds: string[]; skippedCheckedIn: string[] }> {
    const res = await apiRequest<{ deletedIds: string[]; skippedCheckedIn: string[] }>('/api/bookings/bulk-delete', {
      method: 'POST',
      body: JSON.stringify({ ids }),
    })
    const deletedSet = new Set(res.deletedIds)
    await mutate<Booking[]>(
      COLLECTION_KEYS.bookings,
      (current) => (current ?? []).filter((item) => !deletedSet.has(item.id)),
      { revalidate: false },
    )
    return res
  }

  async function deleteRoom(roomId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(`/api/rooms/${roomId}`, { method: 'DELETE' })
    await mutate<Room[]>(
      COLLECTION_KEYS.rooms,
      (current) => (current ?? []).filter((room) => room.id !== roomId),
      { revalidate: false },
    )
  }

  async function deleteCustomer(customerId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(`/api/customers/${customerId}`, { method: 'DELETE' })
    await mutate<Customer[]>(
      COLLECTION_KEYS.customers,
      (current) => (current ?? []).filter((c) => c.id !== customerId),
      { revalidate: false },
    )
  }

  async function bulkDeleteCustomers(
    ids: string[],
  ): Promise<{ deletedIds: string[]; skippedWithBookings: string[] }> {
    const res = await apiRequest<{ deletedIds: string[]; skippedWithBookings: string[] }>(
      '/api/customers/bulk-delete',
      {
        method: 'POST',
        body: JSON.stringify({ ids }),
      },
    )
    const deletedSet = new Set(res.deletedIds)
    await mutate<Customer[]>(
      COLLECTION_KEYS.customers,
      (current) => (current ?? []).filter((c) => !deletedSet.has(c.id)),
      { revalidate: false },
    )
    return res
  }

  async function deleteUser(userId: string): Promise<void> {
    await apiRequest<{ ok: boolean }>(`/api/users/${userId}`, { method: 'DELETE' })
    await mutate<StaffUser[]>(
      COLLECTION_KEYS.users,
      (current) => (current ?? []).filter((u) => u.id !== userId),
      { revalidate: false },
    )
  }

  async function deactivateRoom(roomId: string): Promise<Room> {
    const updated = await apiRequest<Room>(`/api/rooms/${roomId}/deactivate`, {
      method: 'PATCH',
    })
    await mutate<Room[]>(
      COLLECTION_KEYS.rooms,
      (current) => (current ?? []).map((room) => (room.id === updated.id ? updated : room)),
      { revalidate: false },
    )
    return updated
  }

  async function updateRoomImages(
    roomId: string,
    payload: { imageUrl: string; galleryUrls: string[]; description?: string },
  ): Promise<Room> {
    const updated = await apiRequest<Room>(`/api/rooms/${roomId}/images`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
    await mutate<Room[]>(
      COLLECTION_KEYS.rooms,
      (current) => (current ?? []).map((room) => (room.id === updated.id ? updated : room)),
      { revalidate: false },
    )
    return updated
  }

  function retry() {
    const jobs: Promise<unknown>[] = [roomsRequest.mutate(), customersRequest.mutate(), bookingsRequest.mutate()]
    if (isAdmin) {
      jobs.push(usersRequest.mutate())
    }
    return Promise.all(jobs)
  }

  return {
    rooms: roomsRequest.data,
    customers: customersRequest.data,
    bookings: bookingsRequest.data,
    users: usersRequest.data,
    isLoading: requests.some((request) => request.isLoading),
    error: requests.find((request) => request.error)?.error,
    retry,
    saveRoom,
    deleteRoom,
    deactivateRoom,
    updateRoomImages,
    saveCustomer,
    deleteCustomer,
    bulkDeleteCustomers,
    saveUser,
    deleteUser,
    createBooking,
    setBookingStatus,
    confirmDeposit,
    recordPayment,
    deleteBooking,
    bulkDeleteBookings,
  }
}

export function useDashboardData(range: RevenueRange) {
  const { user } = useAuth()
  const isAdmin = user?.role === 'admin'
  const request = useSWR<DashboardData>(isAdmin ? `/api/dashboard?range=${range}` : null, fetcher)
  return {
    dashboard: request.data,
    isLoading: request.isLoading,
    error: request.error,
    retry: () => request.mutate(),
  }
}
