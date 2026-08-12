export function formatFcfa(amount) {
  if (amount === null || amount === undefined) return '—'
  return `${new Intl.NumberFormat('fr-FR').format(amount)} FCFA`
}

export function formatDateTime(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export function formatDate(value) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' }).format(new Date(value))
}
