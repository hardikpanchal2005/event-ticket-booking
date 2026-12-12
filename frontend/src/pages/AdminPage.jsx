import { useCallback, useEffect, useRef, useState } from 'react'
import {
  deleteEvent,
  listEvents,
} from '../api/events'
import AddSeatsDialog from '../components/AddSeatsDialog'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import EventFormDialog from '../components/EventFormDialog'
import Spinner from '../components/Spinner'
import { formatDateTime, formatPrice } from '../utils/format'

function EventActions({ event, onEdit, onAddSeats, onDelete }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="secondary"
        className="min-h-9 px-3 py-2 text-xs"
        aria-label={`Edit ${event.name}`}
        onClick={() => onEdit(event)}
      >
        Edit
      </Button>
      <Button
        variant="secondary"
        className="min-h-9 px-3 py-2 text-xs"
        aria-label={`Add seats to ${event.name}`}
        onClick={() => onAddSeats(event)}
      >
        Add seats
      </Button>
      <Button
        variant="secondary"
        className="min-h-9 border-rose-200 px-3 py-2 text-xs text-rose-700 hover:bg-rose-50"
        aria-label={`Delete ${event.name}`}
        onClick={() => onDelete(event)}
      >
        Delete
      </Button>
    </div>
  )
}

export default function AdminPage() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [eventFormOpen, setEventFormOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState(null)
  const [seatsEvent, setSeatsEvent] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const requestId = useRef(0)

  const fetchEvents = useCallback(() => listEvents(), [])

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

  async function reloadEvents() {
    const currentRequest = ++requestId.current
    setLoading(true)
    setError('')
    try {
      const result = await fetchEvents()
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

  async function completeAction(message) {
    setSuccessMessage(message)
    await reloadEvents()
  }

  function openCreateDialog() {
    setEditingEvent(null)
    setEventFormOpen(true)
  }

  function openEditDialog(event) {
    setEditingEvent(event)
    setEventFormOpen(true)
  }

  async function handleDelete() {
    if (!deleteTarget) {
      return
    }
    await deleteEvent(deleteTarget.id)
    setDeleteTarget(null)
    await completeAction('Event deleted successfully')
  }

  async function handleAddSeats(updatedEvent) {
    setSeatsEvent(null)
    await completeAction(`${updatedEvent.name} seats updated successfully`)
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-700">Management</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Admin
          </h1>
          <p className="mt-2 text-slate-600">
            Manage upcoming event listings and available seats.
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Only upcoming events are listed.
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <span aria-hidden="true" className="mr-2 text-lg leading-none">+</span>
          New event
        </Button>
      </header>

      {successMessage && (
        <div className="mt-6">
          <Alert variant="success">{successMessage}</Alert>
        </div>
      )}

      <section aria-label="Upcoming events" className="mt-8">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white py-16 shadow-sm">
            <Spinner label="Loading events" />
          </div>
        ) : error ? (
          <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm sm:p-10">
            <div className="mb-5">
              <Alert>{error}</Alert>
            </div>
            <Button onClick={reloadEvents}>Retry</Button>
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
              No upcoming events
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Create an event to start offering tickets.
            </p>
            <Button className="mt-6" onClick={openCreateDialog}>
              New event
            </Button>
          </div>
        ) : (
          <>
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:block">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      {['Code', 'Event', 'Venue', 'Category', 'Date', 'Price', 'Seats', 'Actions'].map(
                        (heading) => (
                          <th
                            key={heading}
                            scope="col"
                            className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500"
                          >
                            {heading}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.map((event) => (
                      <tr key={event.id} className="transition hover:bg-slate-50/70">
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-slate-700">
                          {event.code}
                        </td>
                        <td className="min-w-44 px-4 py-4 text-sm font-semibold text-slate-900">
                          {event.name}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                          {event.venue}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm capitalize text-slate-600">
                          {event.category}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                          {formatDateTime(event.starts_at)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-slate-800">
                          {formatPrice(event.price_paise)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-4 text-sm font-semibold text-slate-800">
                          {event.seats_available}
                        </td>
                        <td className="px-4 py-4">
                          <EventActions
                            event={event}
                            onEdit={openEditDialog}
                            onAddSeats={setSeatsEvent}
                            onDelete={setDeleteTarget}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-4 md:hidden">
              {events.map((event) => (
                <article
                  key={event.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold tracking-wide text-indigo-700">
                        {event.code} · <span className="capitalize">{event.category}</span>
                      </p>
                      <h2 className="mt-2 text-lg font-semibold text-slate-900">
                        {event.name}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">{event.venue}</p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                      {event.seats_available} seats
                    </span>
                  </div>
                  <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-slate-600">
                    <span>{formatDateTime(event.starts_at)}</span>
                    <span className="font-semibold text-slate-900">
                      {formatPrice(event.price_paise)}
                    </span>
                  </div>
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <EventActions
                      event={event}
                      onEdit={openEditDialog}
                      onAddSeats={setSeatsEvent}
                      onDelete={setDeleteTarget}
                    />
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </section>

      {eventFormOpen && (
        <EventFormDialog
          key={editingEvent?.id || 'new'}
          event={editingEvent || undefined}
          onClose={() => setEventFormOpen(false)}
          onSaved={(savedEvent) =>
            completeAction(
              editingEvent
                ? `${savedEvent.name} updated successfully`
                : `${savedEvent.name} created successfully`,
            )
          }
        />
      )}

      {seatsEvent && (
        <AddSeatsDialog
          event={seatsEvent}
          onClose={() => setSeatsEvent(null)}
          onAdded={handleAddSeats}
        />
      )}

      {deleteTarget && (
        <ConfirmDialog
          event={deleteTarget}
          confirmLabel="Delete event"
          keepLabel="Keep event"
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
        />
      )}
    </main>
  )
}
