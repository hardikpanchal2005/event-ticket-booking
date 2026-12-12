export default function Spinner({ label = 'Loading' }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="flex items-center justify-center gap-3 text-sm font-medium text-slate-600"
    >
      <span
        aria-hidden="true"
        className="size-5 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600"
      />
      {label}
    </div>
  )
}
