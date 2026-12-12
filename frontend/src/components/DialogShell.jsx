import { useEffect, useRef } from 'react'

export default function DialogShell({
  role = 'dialog',
  labelledBy,
  describedBy,
  onClose,
  dismissible = true,
  panelClassName = '',
  children,
}) {
  const dialogRef = useRef(null)
  const onCloseRef = useRef(onClose)
  const dismissibleRef = useRef(dismissible)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    dismissibleRef.current = dismissible
  }, [dismissible])

  useEffect(() => {
    const opener = document.activeElement
    dialogRef.current?.focus()

    function handleKeyDown(keyboardEvent) {
      if (keyboardEvent.key === 'Escape' && dismissibleRef.current) {
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (opener instanceof HTMLElement) {
        opener.focus()
      }
    }
  }, [])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4 backdrop-blur-sm"
      onClick={(clickEvent) => {
        if (
          clickEvent.target === clickEvent.currentTarget &&
          dismissible
        ) {
          onClose()
        }
      }}
    >
      <section
        ref={dialogRef}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`my-auto w-full rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-950/20 outline-none sm:p-8 ${panelClassName}`}
      >
        {children}
      </section>
    </div>
  )
}
