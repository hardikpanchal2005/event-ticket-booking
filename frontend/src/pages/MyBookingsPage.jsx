export default function MyBookingsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header>
        <p className="text-sm font-semibold text-indigo-700">Your plans</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">
          My Bookings
        </h1>
      </header>
      <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm sm:p-12">
        <p className="font-medium text-slate-800">
          Booking management is coming next.
        </p>
        <p className="mt-2 text-sm text-slate-500">
          Your tickets and upcoming plans will appear here.
        </p>
      </section>
    </main>
  )
}
