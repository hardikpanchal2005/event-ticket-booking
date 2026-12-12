import { formatDateTime, formatPrice, hasStarted } from '../utils/format'

const categoryStyles = {
  concert: 'bg-violet-50 text-violet-700 ring-violet-600/15',
  conference: 'bg-sky-50 text-sky-700 ring-sky-600/15',
  sports: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
  theatre: 'bg-amber-50 text-amber-800 ring-amber-600/20',
}

export default function EventCard({ event, onBook }) {
  const started = hasStarted(event.starts_at)
  const soldOut = event.seats_available === 0
  const categoryStyle =
    categoryStyles[event.category] || 'bg-slate-100 text-slate-700 ring-slate-500/15'
  const buttonLabel = started
    ? 'Already started'
    : soldOut
      ? 'Sold out'
      : 'Book tickets'

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-lg hover:shadow-slate-200/70 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span
          className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ring-1 ring-inset ${categoryStyle}`}
        >
          {event.category}
        </span>
        {started ? (
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            Started
          </span>
        ) : soldOut ? (
          <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">
            Sold out
          </span>
        ) : event.seats_available <= 10 ? (
          <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Only {event.seats_available} left
          </span>
        ) : null}
      </div>

      <h2 className="mt-5 text-xl font-semibold tracking-tight text-slate-900">
        {event.name}
      </h2>
      <p className="mt-2 flex items-center gap-2 text-sm text-slate-600">
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="size-4 shrink-0 text-slate-400"
        >
          <path
            d="M10 17s6-5.2 6-10a6 6 0 1 0-12 0c0 4.8 6 10 6 10Z"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="10" cy="7" r="2" stroke="currentColor" strokeWidth="1.5" />
        </svg>
        {event.venue}
      </p>
      <p className="mt-3 text-sm text-slate-500">
        {formatDateTime(event.starts_at)}
      </p>

      <div className="mt-auto flex items-end justify-between gap-3 pt-6">
        <p className="text-sm text-slate-500">
          <span className="block text-xs">Price per ticket</span>
          <span className="mt-1 block text-lg font-semibold text-slate-900">
            {formatPrice(event.price_paise)}
          </span>
        </p>
        <button
          type="button"
          disabled={started || soldOut}
          onClick={() => onBook(event)}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 disabled:shadow-none"
        >
          {buttonLabel}
        </button>
      </div>
    </article>
  )
}
