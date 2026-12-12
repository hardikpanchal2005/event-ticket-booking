import { useState } from 'react'
import { addSeats } from '../api/events'
import Alert from './Alert'
import Button from './Button'
import DialogShell from './DialogShell'
import FormField from './FormField'

export default function AddSeatsDialog({ event, onClose, onAdded }) {
  const [seats, setSeats] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [serverError, setServerError] = useState('')

  const valid = /^\d+$/.test(seats) && Number(seats) >= 1
  const validationError = valid
    ? ''
    : 'Enter a whole number of seats to add (at least 1).'

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    if (!valid || submitting) {
      return
    }

    setSubmitting(true)
    setServerError('')
    try {
      const updatedEvent = await addSeats(event.id, Number(seats))
      await onAdded(updatedEvent)
      onClose()
    } catch (requestError) {
      setServerError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DialogShell
      role="dialog"
      labelledBy="add-seats-title"
      onClose={onClose}
      panelClassName="max-w-md"
    >
      <p className="text-sm font-semibold text-indigo-700">Inventory</p>
      <h2
        id="add-seats-title"
        className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
      >
        Add seats
      </h2>
      <p className="mt-2 text-sm text-slate-600">{event.name}</p>

      {serverError && (
        <div className="mt-5">
          <Alert>{serverError}</Alert>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          Current seats:{' '}
          <span className="font-semibold text-slate-900">
            {event.seats_available}
          </span>
        </p>
        <FormField
          id="seats-to-add"
          label="Seats to add"
          error={validationError}
        >
          <input
            id="seats-to-add"
            type="number"
            min="1"
            step="1"
            value={seats}
            onChange={(changeEvent) => {
              setSeats(changeEvent.target.value)
              setServerError('')
            }}
            className="mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 px-3 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 aria-[invalid=true]:border-rose-400"
            aria-invalid={!valid}
            aria-describedby={validationError ? 'seats-to-add-error' : undefined}
          />
        </FormField>
        <p aria-live="polite" className="text-sm text-slate-600">
          {valid
            ? `${Number(event.seats_available) + Number(seats)} total seats`
            : 'Enter seats to see the new total.'}
        </p>
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid || submitting} aria-busy={submitting}>
            {submitting ? 'Adding…' : 'Add seats'}
          </Button>
        </div>
      </form>
    </DialogShell>
  )
}
