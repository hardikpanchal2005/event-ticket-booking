export default function EventsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <p className="text-sm font-semibold text-indigo-700">Discover</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          Events
        </h1>
        <p className="mt-2 text-slate-600">
          Your next memorable experience starts here.
        </p>
      </header>
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <p className="font-medium text-slate-800">Event browsing is coming next.</p>
        <p className="mt-2 text-sm text-slate-500">
          Check back soon to explore what is happening near you.
        </p>
      </section>
    </main>
  )
}
