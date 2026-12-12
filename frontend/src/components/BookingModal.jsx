import { useState } from 'react'
import { bookEvent } from '../api/bookings'
import Alert from './Alert'
import Button from './Button'
import DialogShell from './DialogShell'
import { formatDateTime, formatPrice } from '../utils/format'

export default function BookingModal({ event, onClose, onBooked }) {
  const [quantity, setQuantity] = useState('1')
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const ticketCount = Number(quantity)
  const isValid =
    quantity !== '' &&
    Number.isInteger(ticketCount) &&
    ticketCount >= 1 &&
    ticketCount <= event.seats_available
  const validationError = isValid
    ? ''
    : `Enter a whole number between 1 and ${event.seats_available}.`

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!isValid || submitting) {
      return
    }

    setServerError('')
    setSubmitting(true)
    try {
      await bookEvent(event.id, ticketCount)
      onBooked(ticketCount)
      onClose()
    } catch (error) {
      setServerError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  function updateQuantity(value) {
    setQuantity(value)
    setServerError('')
  }

  return (
    <DialogShell
      role="dialog"
      labelledBy="booking-title"
      onClose={onClose}
      panelClassName="max-w-lg"
    >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-indigo-700">Reserve seats</p>
            <h2
              id="booking-title"
              className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
            >
              {event.name}
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {event.venue} · {formatDateTime(event.starts_at)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close booking dialog"
            onClick={onClose}
            className="grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-7 space-y-6">
          {serverError && <Alert>{serverError}</Alert>}

          <div>
            <label
              htmlFor="ticket-quantity"
              className="block text-sm font-medium text-slate-700"
            >
              Number of tickets
            </label>
            <div className="mt-2 flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease tickets"
                disabled={ticketCount <= 1 || !Number.isFinite(ticketCount)}
                onClick={() => updateQuantity(String(Math.max(1, ticketCount - 1)))}
                className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-300 text-lg font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50"
              >
                −
              </button>
              <input
                id="ticket-quantity"
                aria-label="Number of tickets"
                aria-invalid={!isValid}
                aria-describedby={validationError ? 'ticket-quantity-error' : undefined}
                type="number"
                min="1"
                max={event.seats_available}
                step="1"
                value={quantity}
                onChange={(changeEvent) => updateQuantity(changeEvent.target.value)}
                className="h-11 w-full rounded-xl border border-slate-300 px-3 text-center font-semibold text-slate-900 outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 aria-[invalid=true]:border-rose-400"
              />
              <button
                type="button"
                aria-label="Increase tickets"
                disabled={
                  !Number.isInteger(ticketCount) ||
                  ticketCount >= event.seats_available
                }
                onClick={() =>
                  updateQuantity(String(Math.min(event.seats_available, ticketCount + 1)))
                }
                className="grid size-11 shrink-0 place-items-center rounded-xl border border-slate-300 text-lg font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:opacity-50"
              >
                +
              </button>
            </div>
            {validationError && (
              <p
                id="ticket-quantity-error"
                role="alert"
                className="mt-2 text-sm text-rose-700"
              >
                {validationError}
              </p>
            )}
          </div>

          <div
            aria-live="polite"
            className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3"
          >
            <span className="text-sm font-medium text-slate-600">Total</span>
            <span className="text-lg font-semibold text-slate-900">
              {isValid
                ? formatPrice(event.price_paise * ticketCount)
                : '—'}
            </span>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || !isValid}
              aria-busy={submitting}
            >
              {submitting ? 'Booking…' : 'Confirm booking'}
            </Button>
          </div>
        </form>
    </DialogShell>
  )
}
