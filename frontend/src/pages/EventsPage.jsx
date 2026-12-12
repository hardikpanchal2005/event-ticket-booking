import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { listEvents, searchEvents } from '../api/events'
import Alert from '../components/Alert'
import BookingModal from '../components/BookingModal'
import Button from '../components/Button'
import EventCard from '../components/EventCard'
import FilterBar from '../components/FilterBar'
import Spinner from '../components/Spinner'

export default function EventsPage() {
  const [events, setEvents] = useState([])
  const [filters, setFilters] = useState({})
  const [resetKey, setResetKey] = useState(0)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [successMessage, setSuccessMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const requestId = useRef(0)
  const closeBooking = useCallback(() => setSelectedEvent(null), [])

  const fetchEvents = useCallback((nextFilters = {}) => {
    const hasFilters = Object.values(nextFilters).some((value) => value !== '')
    return hasFilters ? searchEvents(nextFilters) : listEvents()
  }, [])

  useEffect(() => {
    const currentRequest = ++requestId.current
    fetchEvents()
      .then((result) => {
        if (currentRequest === requestId.current) {
          setEvents(result)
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
  }, [fetchEvents])

  async function loadEvents(nextFilters = {}) {
    const currentRequest = ++requestId.current
    setLoading(true)
    setError('')
    try {
      const result = await fetchEvents(nextFilters)
      if (currentRequest === requestId.current) {
        setEvents(result)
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

  function handleSearch(nextFilters) {
    setFilters(nextFilters)
    setSuccessMessage('')
    loadEvents(nextFilters)
  }

  function clearFilters() {
    setResetKey((current) => current + 1)
    handleSearch({})
  }

  function handleBookingSuccess(tickets) {
    setSuccessMessage(`Booked ${tickets} tickets for ${selectedEvent.name}`)
    loadEvents(filters)
  }

  function retry() {
    loadEvents(filters)
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8">
        <p className="text-sm font-semibold text-indigo-700">Discover Evently</p>
        <div className="mt-2 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
              Find your next event
            </h1>
            <p className="mt-2 max-w-2xl text-slate-600">
              Explore live experiences, discover something new, and book your seats.
            </p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-800">
            <span aria-hidden="true" className="size-2 rounded-full bg-amber-400" />
            Make a memory
          </span>
        </div>
      </header>

      {successMessage && (
        <div className="mb-6">
          <Alert variant="success">
            <span>{successMessage}. </span>
            <Link
              to="/bookings"
              className="font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
            >
              View my bookings
            </Link>
          </Alert>
        </div>
      )}

      <FilterBar key={resetKey} onSearch={handleSearch} />

      <section aria-label="Event results" className="mt-8">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 shadow-sm">
            <Spinner label="Loading events" />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
            <div className="mb-5">
              <Alert>{error}</Alert>
            </div>
            <Button onClick={retry}>Retry</Button>
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:py-20">
            <span
              aria-hidden="true"
              className="mx-auto grid size-14 place-items-center rounded-2xl bg-indigo-50 text-2xl text-indigo-600"
            >
              ✦
            </span>
            <h2 className="mt-5 text-xl font-semibold text-slate-900">
              No events match your filters
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Try a different search or clear the filters to see all upcoming events.
            </p>
            <Button className="mt-6" onClick={clearFilters}>
              Clear filters
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={setSelectedEvent}
              />
            ))}
          </div>
        )}
      </section>

      {selectedEvent && (
        <BookingModal
          event={selectedEvent}
          onClose={closeBooking}
          onBooked={handleBookingSuccess}
        />
      )}
    </main>
  )
}
