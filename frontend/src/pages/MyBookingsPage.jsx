import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { cancelBooking, listMyBookings } from '../api/bookings'
import Alert from '../components/Alert'
import BookingCard from '../components/BookingCard'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import Spinner from '../components/Spinner'
import { hasStarted } from '../utils/format'

const filters = ['All', 'Upcoming', 'Cancelled', 'Past']

function getBookingFilter(booking) {
  if (booking.status === 'CANCELLED') {
    return 'Cancelled'
  }
  return hasStarted(booking.event.starts_at) ? 'Past' : 'Upcoming'
}

function getCounts(bookings) {
  return bookings.reduce(
    (counts, booking) => {
      counts.All += 1
      counts[getBookingFilter(booking)] += 1
      return counts
    },
    { All: 0, Upcoming: 0, Cancelled: 0, Past: 0 },
  )
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([])
  const [activeFilter, setActiveFilter] = useState('All')
  const [selectedBooking, setSelectedBooking] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestId = useRef(0)

  const fetchBookings = useCallback(() => listMyBookings(), [])

  useEffect(() => {
    const currentRequest = ++requestId.current
    fetchBookings()
      .then((result) => {
        if (currentRequest === requestId.current) {
          setBookings(result)
          setError('')
        }
      })
      .catch((requestError) => {
        if (currentRequest === requestId.current) {
          setError(requestError.message)
        }
      })
      .finally(() => {
        if (currentRequest === requestId.current) {
          setLoading(false)
        }
      })
  }, [fetchBookings])

  const counts = useMemo(() => getCounts(bookings), [bookings])
  const visibleBookings = useMemo(
    () =>
      activeFilter === 'All'
        ? bookings
        : bookings.filter(
            (booking) => getBookingFilter(booking) === activeFilter,
          ),
    [activeFilter, bookings],
  )

  const closeDialog = useCallback(() => setSelectedBooking(null), [])

  async function retryLoading() {
    const currentRequest = ++requestId.current
    setLoading(true)
    setError('')
    try {
      const result = await fetchBookings()
      if (currentRequest === requestId.current) {
        setBookings(result)
        setError('')
      }
    } catch (requestError) {
      if (currentRequest === requestId.current) {
        setError(requestError.message)
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false)
      }
    }
  }

  async function confirmCancellation() {
    if (!selectedBooking) {
      return
    }

    try {
      const updatedBooking = await cancelBooking(selectedBooking.id)
      setBookings((current) =>
        current.map((booking) =>
          booking.id === updatedBooking.id ? updatedBooking : booking,
        ),
      )
      setSuccessMessage('Booking cancelled successfully')
      closeDialog()
    } catch (requestError) {
      if (requestError.status === 400 || requestError.status === 409) {
        try {
          const currentBookings = await fetchBookings()
          setBookings(currentBookings)
          setError('')
        } catch (refreshError) {
          setError(refreshError.message)
        }
      }
      throw requestError
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-700">Your plans</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            My Bookings
          </h1>
          <p className="mt-2 text-slate-600">
            Your tickets and upcoming experiences, all in one place.
          </p>
        </div>
        <Link
          to="/events"
          className="inline-flex min-h-11 w-fit items-center justify-center rounded-xl px-4 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
        >
          Browse events
          <span aria-hidden="true" className="ml-2">→</span>
        </Link>
      </header>

      {successMessage && (
        <div className="mt-6">
          <Alert variant="success">{successMessage}</Alert>
        </div>
      )}

      {error && bookings.length > 0 && (
        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <Alert>{error}</Alert>
          </div>
          <Button variant="secondary" onClick={retryLoading}>
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <nav
          aria-label="Filter bookings"
          className="mt-8 flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm"
        >
          {filters.map((filter) => (
            <button
              key={filter}
              type="button"
              aria-label={`${filter} ${counts[filter]} bookings`}
              aria-pressed={activeFilter === filter}
              onClick={() => setActiveFilter(filter)}
              className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 ${
                activeFilter === filter
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {filter}
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  activeFilter === filter
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {counts[filter]}
              </span>
            </button>
          ))}
        </nav>
      )}

      <section aria-label="Your bookings" className="mt-6">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 shadow-sm">
            <Spinner label="Loading your bookings" />
          </div>
        ) : error && bookings.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
            <div className="mb-5">
              <Alert>{error}</Alert>
            </div>
            <Button onClick={retryLoading}>Retry</Button>
          </div>
        ) : bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:py-20">
            <span
              aria-hidden="true"
              className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600"
            >
              ♡
            </span>
            <h2 className="mt-5 text-xl font-semibold text-slate-900">
              You have no bookings yet
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Find a live experience and your tickets will show up here.
            </p>
            <Link
              to="/events"
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
            >
              Explore events
            </Link>
          </div>
        ) : visibleBookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center shadow-sm">
            <p className="font-medium text-slate-800">
              No {activeFilter.toLowerCase()} bookings
            </p>
            <p className="mt-2 text-sm text-slate-500">
              Choose another filter to see more of your bookings.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleBookings.map((booking) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                onCancel={setSelectedBooking}
              />
            ))}
          </div>
        )}
      </section>

      {selectedBooking && (
        <ConfirmDialog
          booking={selectedBooking}
          onConfirm={confirmCancellation}
          onClose={closeDialog}
        />
      )}
    </main>
  )
}
