export function formatPrice(paise) {
  const rupees = paise / 100
  const fractionDigits = Number.isInteger(rupees) ? 0 : 2

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(rupees)
}

export function formatDateTime(value) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function hasStarted(value) {
  return new Date(value).getTime() <= Date.now()
}
