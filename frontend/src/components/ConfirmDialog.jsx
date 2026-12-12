import { useEffect, useRef, useState } from 'react'
import { formatDateTime, formatPrice } from '../utils/format'
import Alert from './Alert'
import Button from './Button'

export default function ConfirmDialog({ booking, onConfirm, onClose }) {
  const dialogRef = useRef(null)
  const submittingRef = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    submittingRef.current = submitting
  }, [submitting])

  useEffect(() => {
    const opener = document.activeElement
    dialogRef.current?.focus()

    function handleKeyDown(keyboardEvent) {
      if (keyboardEvent.key === 'Escape' && !submittingRef.current) {
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (opener instanceof HTMLElement) {
        opener.focus()
      }
    }
  }, [onClose])

  async function handleConfirm() {
    setError('')
    setSubmitting(true)
    try {
      await onConfirm()
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget && !submitting) {
          onClose()
        }
      }}
    >
      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cancel-booking-title"
        aria-describedby="cancel-booking-description"
        tabIndex={-1}
        className="my-auto w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/20 outline-none sm:p-8"
      >
        <div className="grid size-12 place-items-center rounded-2xl bg-rose-50 text-rose-700">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            className="size-6"
          >
            <path
              d="M12 8v4m0 4h.01M10.3 3.9 2.8 17a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3l-7.5-13.1a2 2 0 0 0-3.4 0Z"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <h2
          id="cancel-booking-title"
          className="mt-5 text-2xl font-semibold tracking-tight text-slate-900"
        >
          Cancel this booking?
        </h2>
        <p id="cancel-booking-description" className="mt-2 text-sm text-slate-600">
          This will cancel your booking for{' '}
          <span className="font-semibold text-slate-900">
            {booking.event.name}
          </span>
          .
        </p>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <p className="font-semibold text-slate-900">{booking.event.name}</p>
          <p className="mt-1 text-sm text-slate-600">
            {booking.event.venue} · {formatDateTime(booking.event.starts_at)}
          </p>
          <p className="mt-3 text-sm text-slate-600">
            {booking.tickets} {booking.tickets === 1 ? 'seat' : 'seats'} will be
            returned.
          </p>
          <p className="mt-1 text-sm font-medium text-slate-700">
            Booking total: {formatPrice(booking.total_price_paise)}
          </p>
        </div>

        {error && (
          <div className="mt-4">
            <Alert>{error}</Alert>
          </div>
        )}

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            variant="secondary"
            disabled={submitting}
            onClick={onClose}
          >
            Keep booking
          </Button>
          <Button
            disabled={submitting}
            aria-busy={submitting}
            aria-label="Yes, cancel"
            className="bg-rose-600 hover:bg-rose-700 focus-visible:outline-rose-600"
            onClick={handleConfirm}
          >
            {submitting ? 'Cancelling…' : 'Yes, cancel'}
          </Button>
        </div>
      </section>
    </div>
  )
}
