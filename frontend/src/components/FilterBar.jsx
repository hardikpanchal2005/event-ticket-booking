import { useState } from 'react'
import Alert from './Alert'
import Button from './Button'

const emptyFilters = {
  name: '',
  venue: '',
  category: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
}

const inputClass =
  'mt-1.5 block min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100'

export default function FilterBar({ onSearch }) {
  const [filters, setFilters] = useState(emptyFilters)
  const [error, setError] = useState('')

  function updateField(event) {
    const { name, value } = event.target
    setFilters((current) => ({ ...current, [name]: value }))
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (
      filters.min_price !== '' &&
      filters.max_price !== '' &&
      Number(filters.min_price) > Number(filters.max_price)
    ) {
      setError('Minimum price cannot be greater than maximum price.')
      return
    }
    if (
      filters.date_from &&
      filters.date_to &&
      filters.date_from > filters.date_to
    ) {
      setError('Date from cannot be after date to.')
      return
    }

    const filledFilters = Object.fromEntries(
      Object.entries(filters)
        .map(([key, value]) => [key, value.trim()])
        .filter(([, value]) => value !== ''),
    )
    onSearch(filledFilters)
  }

  function clearFilters() {
    setFilters(emptyFilters)
    setError('')
    onSearch({})
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      aria-label="Filter events"
    >
      {error && (
        <div className="mb-4" aria-live="polite">
          <Alert>{error}</Alert>
        </div>
      )}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label htmlFor="filter-name" className="block text-sm font-medium text-slate-700">
            Event name
          </label>
          <input
            id="filter-name"
            name="name"
            value={filters.name}
            onChange={updateField}
            placeholder="Search events"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="filter-venue" className="block text-sm font-medium text-slate-700">
            Venue
          </label>
          <input
            id="filter-venue"
            name="venue"
            value={filters.venue}
            onChange={updateField}
            placeholder="Any venue"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="filter-category" className="block text-sm font-medium text-slate-700">
            Category
          </label>
          <select
            id="filter-category"
            name="category"
            value={filters.category}
            onChange={updateField}
            className={inputClass}
          >
            <option value="">All categories</option>
            <option value="concert">Concert</option>
            <option value="conference">Conference</option>
            <option value="sports">Sports</option>
            <option value="theatre">Theatre</option>
          </select>
        </div>
        <div>
          <label htmlFor="filter-date-from" className="block text-sm font-medium text-slate-700">
            Date from
          </label>
          <input
            id="filter-date-from"
            type="date"
            name="date_from"
            value={filters.date_from}
            onChange={updateField}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="filter-date-to" className="block text-sm font-medium text-slate-700">
            Date to
          </label>
          <input
            id="filter-date-to"
            type="date"
            name="date_to"
            value={filters.date_to}
            onChange={updateField}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="filter-min-price" className="block text-sm font-medium text-slate-700">
            Minimum price (₹)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min="0"
            step="any"
            name="min_price"
            value={filters.min_price}
            onChange={updateField}
            placeholder="0"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="filter-max-price" className="block text-sm font-medium text-slate-700">
            Maximum price (₹)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min="0"
            step="any"
            name="max_price"
            value={filters.max_price}
            onChange={updateField}
            placeholder="Any price"
            className={inputClass}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="secondary" onClick={clearFilters}>
          Clear
        </Button>
        <Button type="submit">Search</Button>
      </div>
    </form>
  )
}
