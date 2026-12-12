import { useState } from 'react'
import { createEvent, updateEvent } from '../api/events'
import { toFormValues, toPayload, validateEventForm } from '../utils/eventForm'
import Alert from './Alert'
import Button from './Button'
import DialogShell from './DialogShell'
import FormField from './FormField'

const inputClass =
  'mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 aria-[invalid=true]:border-rose-400'

export default function EventFormDialog({ event, onClose, onSaved }) {
  const [values, setValues] = useState(() => toFormValues(event))
  const [errors, setErrors] = useState({})
  const [serverError, setServerError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const editing = Boolean(event)

  function updateField(changeEvent) {
    const { name, value } = changeEvent.target
    setValues((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setServerError('')
  }

  async function handleSubmit(submitEvent) {
    submitEvent.preventDefault()
    const nextErrors = validateEventForm(values, { isNew: !editing })
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) {
      return
    }

    setServerError('')
    setSubmitting(true)
    try {
      const payload = toPayload(values)
      const savedEvent = editing
        ? await updateEvent(event.id, payload)
        : await createEvent(payload)
      await onSaved(savedEvent)
      onClose()
    } catch (requestError) {
      setServerError(requestError.message)
    } finally {
      setSubmitting(false)
    }
  }

  function fieldProps(name) {
    return {
      'aria-invalid': Boolean(errors[name]),
      'aria-describedby': errors[name] ? `${name}-error` : undefined,
    }
  }

  return (
    <DialogShell
      role="dialog"
      labelledBy="event-form-title"
      onClose={onClose}
      panelClassName="max-w-2xl"
    >
      <div>
        <p className="text-sm font-semibold text-indigo-700">
          Event details
        </p>
        <h2
          id="event-form-title"
          className="mt-1 text-2xl font-semibold tracking-tight text-slate-900"
        >
          {editing ? 'Edit event' : 'Create event'}
        </h2>
      </div>

      <form
        noValidate
        onSubmit={handleSubmit}
        className="mt-6 space-y-5"
        aria-live="polite"
      >
        {serverError && <Alert>{serverError}</Alert>}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="event-code"
            label="Event code"
            error={errors.code}
            errorId="code-error"
          >
            <input
              id="event-code"
              name="code"
              autoComplete="off"
              value={values.code}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('code')}
            />
          </FormField>
          <FormField
            id="event-name"
            label="Event name"
            error={errors.name}
            errorId="name-error"
          >
            <input
              id="event-name"
              name="name"
              value={values.name}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('name')}
            />
          </FormField>
          <FormField
            id="event-venue"
            label="Venue"
            error={errors.venue}
            errorId="venue-error"
          >
            <input
              id="event-venue"
              name="venue"
              value={values.venue}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('venue')}
            />
          </FormField>
          <FormField
            id="event-category"
            label="Category"
            error={errors.category}
            errorId="category-error"
          >
            <select
              id="event-category"
              name="category"
              value={values.category}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('category')}
            >
              <option value="">Select a category</option>
              <option value="concert">Concert</option>
              <option value="conference">Conference</option>
              <option value="sports">Sports</option>
              <option value="theatre">Theatre</option>
            </select>
          </FormField>
          <FormField
            id="event-starts-at"
            label="Date and time"
            error={errors.starts_at}
            errorId="starts_at-error"
          >
            <input
              id="event-starts-at"
              type="datetime-local"
              name="starts_at"
              value={values.starts_at}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('starts_at')}
            />
          </FormField>
          <FormField
            id="event-price"
            label="Price in rupees"
            error={errors.price}
            errorId="price-error"
          >
            <input
              id="event-price"
              type="number"
              min="0"
              step="any"
              name="price"
              value={values.price}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('price')}
            />
          </FormField>
          <FormField
            id="event-seats"
            label="Available seats"
            error={errors.seats_available}
            errorId="seats_available-error"
          >
            <input
              id="event-seats"
              type="number"
              min="0"
              step="1"
              name="seats_available"
              value={values.seats_available}
              onChange={updateField}
              className={inputClass}
              {...fieldProps('seats_available')}
            />
          </FormField>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-end">
          <Button variant="secondary" disabled={submitting} onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={submitting} aria-busy={submitting}>
            {submitting
              ? 'Saving…'
              : editing
                ? 'Save changes'
                : 'Create event'}
          </Button>
        </div>
      </form>
    </DialogShell>
  )
}
