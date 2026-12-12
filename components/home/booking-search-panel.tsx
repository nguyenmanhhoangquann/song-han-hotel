'use client'

import { useState, type FormEvent, type ReactNode } from 'react'

type SearchStatus = 'idle' | 'loading' | 'result' | 'empty'
type SearchErrors = { checkIn?: string; checkOut?: string }

const MAX_GUESTS = 6
const MAX_GUESTS_WITH_SAMPLE_AVAILABILITY = 4
const SAMPLE_AVAILABLE_ROOMS = 5
const SEARCH_DELAY_MS = 700
const MS_PER_DAY = 24 * 60 * 60 * 1000
const GUEST_OPTIONS = Array.from({ length: MAX_GUESTS }, (_, index) => index + 1)

const fieldClassName =
  'h-12 w-full border border-ivory/30 bg-ivory px-3 text-lg text-cocoa focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-honey-light'

function getLocalIsoDate(date: Date) {
  const offsetMs = date.getTimezoneOffset() * 60 * 1000
  return new Date(date.getTime() - offsetMs).toISOString().slice(0, 10)
}

function validateSearch(checkIn: string, checkOut: string, today: string): SearchErrors {
  const errors: SearchErrors = {}

  if (!checkIn) {
    errors.checkIn = 'Vui lòng chọn ngày nhận phòng.'
  } else if (checkIn < today) {
    errors.checkIn = 'Ngày nhận phòng không được trước hôm nay.'
  }

  if (!checkOut) {
    errors.checkOut = 'Vui lòng chọn ngày trả phòng.'
  } else if (checkIn && checkOut <= checkIn) {
    errors.checkOut = 'Ngày trả phòng phải sau ngày nhận phòng.'
  }

  return errors
}

function countNights(checkIn: string, checkOut: string) {
  return Math.round((Date.parse(checkOut) - Date.parse(checkIn)) / MS_PER_DAY)
}

type SearchFieldProps = {
  id: string
  label: string
  error?: string
  children: ReactNode
}

function SearchField({ id, label, error, children }: SearchFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-base tracking-[0.15em] text-honey-light uppercase">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} className="text-base text-ivory">
          {error}
        </p>
      )}
    </div>
  )
}

export function BookingSearchPanel() {
  const [today] = useState(() => getLocalIsoDate(new Date()))
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(2)
  const [errors, setErrors] = useState<SearchErrors>({})
  const [status, setStatus] = useState<SearchStatus>('idle')
  const [message, setMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const nextErrors = validateSearch(checkIn, checkOut, today)
    setErrors(nextErrors)
    if (nextErrors.checkIn || nextErrors.checkOut) {
      setStatus('idle')
      setMessage('')
      return
    }

    const nights = countNights(checkIn, checkOut)
    setStatus('loading')
    setMessage('')
    await new Promise((resolve) => setTimeout(resolve, SEARCH_DELAY_MS))

    if (guests > MAX_GUESTS_WITH_SAMPLE_AVAILABILITY) {
      setStatus('empty')
      setMessage(
        `Chưa có phòng phù hợp cho ${guests} khách trong ${nights} đêm. Vui lòng liên hệ lễ tân để được hỗ trợ.`,
      )
      return
    }

    setStatus('result')
    setMessage(
      `Còn ${SAMPLE_AVAILABLE_ROOMS} phòng phù hợp cho ${guests} khách, ${nights} đêm. Đây là kết quả minh họa.`,
    )
  }

  return (
    <section
      id="dat-phong"
      aria-labelledby="booking-title"
      className="scroll-mt-20 bg-cocoa px-4 pt-8 pb-2 text-ivory sm:px-6 lg:px-8"
    >
      <h2 id="booking-title" className="sr-only">
        Tìm phòng trống
      </h2>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="mx-auto grid max-w-6xl gap-5 md:grid-cols-[1fr_1fr_0.6fr_auto] md:items-end"
      >
        <SearchField id="check-in" label="Ngày nhận phòng" error={errors.checkIn}>
          <input
            id="check-in"
            name="checkIn"
            type="date"
            min={today}
            value={checkIn}
            onChange={(event) => setCheckIn(event.target.value)}
            aria-invalid={Boolean(errors.checkIn)}
            aria-describedby={errors.checkIn ? 'check-in-error' : undefined}
            className={fieldClassName}
          />
        </SearchField>

        <SearchField id="check-out" label="Ngày trả phòng" error={errors.checkOut}>
          <input
            id="check-out"
            name="checkOut"
            type="date"
            min={checkIn || today}
            value={checkOut}
            onChange={(event) => setCheckOut(event.target.value)}
            aria-invalid={Boolean(errors.checkOut)}
            aria-describedby={errors.checkOut ? 'check-out-error' : undefined}
            className={fieldClassName}
          />
        </SearchField>

        <SearchField id="guests" label="Số khách">
          <select
            id="guests"
            name="guests"
            value={guests}
            onChange={(event) => setGuests(Number(event.target.value))}
            className={fieldClassName}
          >
            {GUEST_OPTIONS.map((count) => (
              <option key={count} value={count}>
                {count} khách
              </option>
            ))}
          </select>
        </SearchField>

        <button
          type="submit"
          disabled={status === 'loading'}
          className="h-12 w-full bg-honey-light px-8 text-base tracking-[0.2em] text-cocoa-deep uppercase transition-colors hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ivory disabled:opacity-70 md:w-auto"
        >
          {status === 'loading' ? 'Đang tìm...' : 'Tìm phòng'}
        </button>
      </form>

      <div role="status" aria-live="polite" className="mx-auto mt-4 min-h-7 max-w-6xl text-lg">
        {status === 'loading' && <p className="text-ivory/85">Đang kiểm tra phòng trống...</p>}
        {status === 'result' && <p className="text-honey-light">{message}</p>}
        {status === 'empty' && <p className="text-ivory">{message}</p>}
      </div>
    </section>
  )
}
