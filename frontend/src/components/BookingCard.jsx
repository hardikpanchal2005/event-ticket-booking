import { formatDateTime, formatPrice, hasStarted } from '../utils/format'
import Button from './Button'

export default function BookingCard({ booking, onCancel }) {
  const pastConfirmed =
    booking.status === 'CONFIRMED' && hasStarted(booking.event.starts_at)
  const confirmed = booking.status === 'CONFIRMED'

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md sm:p-6">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight text-slate-900">
              {booking.event.name}
            </h2>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                confirmed
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {confirmed ? 'Confirmed' : 'Cancelled'}
            </span>
            {pastConfirmed && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                Past event
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-slate-600">{booking.event.venue}</p>
          <p className="mt-1 text-sm text-slate-500">
            {formatDateTime(booking.event.starts_at)}
          </p>
        </div>

        <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
          <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Total paid
          </span>
          <span className="text-xl font-semibold text-slate-900">
            {formatPrice(booking.total_price_paise)}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-4 border-t border-slate-100 pt-4 sm:flex-row sm:items-end sm:justify-between">
        <dl className="grid grid-cols-2 gap-x-8 gap-y-3">
          <div>
            <dt className="text-xs font-medium text-slate-500">Tickets</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-800">
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium text-slate-500">Booked on</dt>
            <dd className="mt-1 text-sm font-semibold text-slate-800">
              {formatDateTime(booking.booked_at)}
            </dd>
          </div>
        </dl>

        {booking.can_cancel && confirmed && (
          <Button
            variant="secondary"
            className="w-full border-rose-200 text-rose-700 hover:bg-rose-50 sm:w-auto"
            onClick={() => onCancel(booking)}
          >
            Cancel booking
          </Button>
        )}
      </div>
    </article>
  )
}
