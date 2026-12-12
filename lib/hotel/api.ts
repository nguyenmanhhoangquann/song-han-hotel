'use client'

const TOKEN_STORAGE_KEY = 'songhan_auth_token'
export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:5000').replace(/\/+$/, '')

export class ApiError extends Error {
  status: number
  fieldErrors?: Record<string, string>

  constructor(status: number, message: string, fieldErrors?: Record<string, string>) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem(TOKEN_STORAGE_KEY) ?? window.sessionStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setAuthToken(token: string, rememberMe: boolean): void {
  if (typeof window === 'undefined') return
  clearAuthToken()
  if (rememberMe) {
    window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  } else {
    window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token)
  }
}

export function clearAuthToken(): void {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  window.sessionStorage.removeItem(TOKEN_STORAGE_KEY)
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const token = getAuthToken()
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    })
  } catch {
    throw new ApiError(0, 'Không thể kết nối tới máy chủ backend. Vui lòng kiểm tra kết nối.')
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok) {
    if (response.status === 401 && path !== '/api/auth/login') {
      clearAuthToken()
    }
    const message =
      (payload && typeof payload.error === 'string' && payload.error) ||
      `Yêu cầu thất bại (${response.status}).`
    const fieldErrors =
      payload && payload.errors && typeof payload.errors === 'object'
        ? (payload.errors as Record<string, string>)
        : undefined
    throw new ApiError(response.status, message, fieldErrors)
  }

  return payload as T
}

export async function uploadHotelImage(file: File): Promise<string> {
  const formData = new FormData()
  formData.append('file', file)

  const headers = new Headers()
  const token = getAuthToken()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}/api/settings/upload-image`, {
      method: 'POST',
      headers,
      body: formData,
    })
  } catch {
    throw new ApiError(0, 'Không thể kết nối tới máy chủ để tải ảnh lên.')
  }

  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.url) {
    throw new ApiError(
      response.status,
      (payload && typeof payload.error === 'string' && payload.error) || 'Tải ảnh thất bại.',
    )
  }
  return String(payload.url)
}
