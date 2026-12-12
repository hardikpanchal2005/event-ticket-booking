export default function FormField({ id, label, error, errorId, children }) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-slate-700">
        {label}
      </label>
      {children}
      {error && (
        <p
          id={errorId || `${id}-error`}
          className="mt-1.5 text-sm text-rose-700"
        >
          {error}
        </p>
      )}
    </div>
  )
}
