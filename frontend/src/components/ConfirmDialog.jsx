import { useState } from 'react'
import { formatDateTime, formatPrice } from '../utils/format'
import Alert from './Alert'
import Button from './Button'
import DialogShell from './DialogShell'

export default function ConfirmDialog({
  booking,
  event,
  onConfirm,
  onClose,
  title,
  description,
  confirmLabel,
  keepLabel,
}) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const resolvedTitle =
    title || (booking ? 'Cancel this booking?' : 'Delete this event?')
  const resolvedDescription =
    description ||
    (booking
      ? 'This will cancel your booking for '
      : `This will permanently delete ${event?.name || 'this event'}.`)
  const resolvedConfirmLabel =
    confirmLabel || (booking ? 'Yes, cancel' : 'Delete event')
  const resolvedKeepLabel = keepLabel || (booking ? 'Keep booking' : 'Keep event')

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
    <DialogShell
      role="alertdialog"
      labelledBy="cancel-booking-title"
      describedBy="cancel-booking-description"
      onClose={onClose}
      dismissible={!submitting}
      panelClassName="max-w-lg"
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
          {resolvedTitle}
        </h2>
        <p id="cancel-booking-description" className="mt-2 text-sm text-slate-600">
          {booking ? (
            <>
              {resolvedDescription}
              <span className="font-semibold text-slate-900">
                {booking.event.name}
              </span>
              .
            </>
          ) : (
            resolvedDescription
          )}
        </p>

        {booking ? (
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
        ) : (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="font-semibold text-slate-900">{event.name}</p>
            <p className="mt-1 text-sm text-slate-600">
              {event.code} · {event.venue}
            </p>
          </div>
        )}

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
            {resolvedKeepLabel}
          </Button>
          <Button
            variant="danger"
            disabled={submitting}
            aria-busy={submitting}
            aria-label={resolvedConfirmLabel}
            onClick={handleConfirm}
          >
            {submitting
              ? booking
                ? 'Cancelling…'
                : 'Deleting…'
              : resolvedConfirmLabel}
          </Button>
        </div>
    </DialogShell>
  )
}
