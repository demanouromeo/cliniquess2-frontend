import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api from '../../lib/api'
import { formatFcfa, formatDate, formatDateTime } from '../../lib/format'
import { Button, TextInput, TableSkeleton } from '../../components/ui'

const TABS = ['revenue', 'patients', 'appointments', 'clinicalActivity', 'inventory']

const SLUGS = {
  revenue: 'revenue',
  patients: 'patients',
  appointments: 'appointments',
  clinicalActivity: 'clinical-activity',
  inventory: 'inventory',
}

const METHOD_LABELS = {
  cash: 'Espèces',
  mtn_momo: 'MTN MoMo',
  orange_money: 'Orange Money',
  bank_card: 'Carte bancaire',
  insurance: 'Assurance',
}

function toDateInputValue(date) {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function defaultFrom() {
  const d = new Date()
  return toDateInputValue(new Date(d.getFullYear(), d.getMonth(), 1))
}

function defaultTo() {
  return toDateInputValue(new Date())
}

function StatTile({ label, value }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="mt-1 text-xl font-semibold text-gray-800">{value}</div>
    </div>
  )
}

function buildSummaryTiles(tab, summary, t) {
  if (!summary) return []

  switch (tab) {
    case 'revenue':
      return [
        { label: t('reports.revenue.totalAmount'), value: formatFcfa(summary.total_amount) },
        { label: t('reports.revenue.paymentCount'), value: summary.payment_count },
        ...summary.by_method.map((m) => ({
          label: METHOD_LABELS[m.method] || m.method,
          value: `${formatFcfa(m.total)} (${m.count})`,
        })),
      ]
    case 'patients':
      return [
        { label: t('reports.patients.total'), value: summary.total },
        { label: t('patients.male'), value: summary.male },
        { label: t('patients.female'), value: summary.female },
      ]
    case 'appointments':
      return Object.entries(summary.by_status || {}).map(([status, count]) => ({
        label: t(`appointments.status.${status}`),
        value: count,
      }))
    case 'clinicalActivity':
      return [
        { label: t('consultations.title'), value: summary.consultations },
        { label: t('admissions.title'), value: summary.admissions },
        { label: t('deliveries.title'), value: summary.deliveries },
        { label: t('laboratory.title'), value: summary.lab_orders },
        { label: t('imaging.title'), value: summary.imaging_orders },
        { label: t('prescriptions.title'), value: summary.prescriptions },
      ]
    case 'inventory':
      return [
        { label: t('reports.inventory.totalIn'), value: summary.total_in },
        { label: t('reports.inventory.totalOut'), value: summary.total_out },
        { label: t('reports.inventory.medicationsMoved'), value: summary.medications_moved },
      ]
    default:
      return []
  }
}

function getColumns(tab, t) {
  switch (tab) {
    case 'revenue':
      return [
        { key: 'date', label: t('reports.columns.date'), render: (r) => formatDate(r.date) },
        { key: 'total', label: t('reports.columns.total'), render: (r) => formatFcfa(r.total) },
        { key: 'count', label: t('reports.columns.paymentsCount'), render: (r) => r.count },
      ]
    case 'patients':
      return [
        { key: 'patient_number', label: t('patients.patientNumber'), render: (r) => r.patient_number },
        { key: 'full_name', label: t('patients.fullName'), render: (r) => r.full_name },
        {
          key: 'sex',
          label: t('patients.sex'),
          render: (r) => (r.sex === 'M' ? t('patients.male') : r.sex === 'F' ? t('patients.female') : '—'),
        },
        { key: 'phone', label: t('patients.phone'), render: (r) => r.phone || '—' },
        { key: 'created_at', label: t('reports.columns.registeredAt'), render: (r) => formatDate(r.created_at) },
      ]
    case 'appointments':
      return [
        { key: 'patient_name', label: t('appointments.patient'), render: (r) => r.patient_name || '—' },
        { key: 'doctor_name', label: t('appointments.doctor'), render: (r) => r.doctor_name || '—' },
        { key: 'scheduled_at', label: t('appointments.scheduledAt'), render: (r) => formatDateTime(r.scheduled_at) },
        { key: 'status', label: t('common.status'), render: (r) => t(`appointments.status.${r.status}`) },
        { key: 'reason', label: t('appointments.reason'), render: (r) => r.reason || '—' },
      ]
    case 'clinicalActivity':
      return [
        { key: 'date', label: t('reports.columns.date'), render: (r) => formatDate(r.date) },
        { key: 'consultations', label: t('consultations.title'), render: (r) => r.consultations },
        { key: 'admissions', label: t('admissions.title'), render: (r) => r.admissions },
        { key: 'lab_orders', label: t('laboratory.title'), render: (r) => r.lab_orders },
        { key: 'imaging_orders', label: t('imaging.title'), render: (r) => r.imaging_orders },
      ]
    case 'inventory':
      return [
        { key: 'medication', label: t('pharmacy.name'), render: (r) => r.medication || '—' },
        { key: 'type', label: t('pharmacy.movementType'), render: (r) => t(`pharmacy.type.${r.type}`) },
        { key: 'total_quantity', label: t('reports.columns.totalQuantity'), render: (r) => r.total_quantity },
        { key: 'movement_count', label: t('reports.columns.movementCount'), render: (r) => r.movement_count },
      ]
    default:
      return []
  }
}

export default function ReportsPage() {
  const { t } = useTranslation()
  const [tab, setTab] = useState('revenue')
  const [from, setFrom] = useState(defaultFrom)
  const [to, setTo] = useState(defaultTo)

  const slug = SLUGS[tab]

  const { data, isLoading } = useQuery({
    queryKey: ['reports', slug, from, to],
    queryFn: () => api.get(`/reports/${slug}`, { params: { from, to } }).then((res) => res.data),
  })

  const columns = getColumns(tab, t)
  const tiles = buildSummaryTiles(tab, data?.summary, t)
  const exportHref = (format) => `/api/reports/${slug}?from=${from}&to=${to}&export=${format}`

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold text-gray-800">{t('reports.title')}</h1>

      <div className="flex flex-wrap gap-1 border-b border-gray-200">
        {TABS.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`rounded-t-md px-3 py-2 text-sm font-medium transition-colors ${
              tab === key
                ? 'border-b-2 border-brand-green-600 text-brand-green-700'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t(`reports.tabs.${key}`)}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-end gap-3">
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">{t('reports.from')}</span>
            <TextInput type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium text-gray-700">{t('reports.to')}</span>
            <TextInput type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </label>
        </div>
        <div className="flex gap-2">
          <Button href={exportHref('csv')} variant="secondary">
            {t('reports.exportCsv')}
          </Button>
          <Button href={exportHref('pdf')} variant="secondary">
            {t('reports.exportPdf')}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <StatTile key={tile.label} label={tile.label} value={tile.value} />
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              {columns.map((col) => (
                <th key={col.key} className="px-4 py-2">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={columns.length} />}
            {!isLoading && (data?.rows?.length ?? 0) === 0 && (
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={columns.length}>
                  {t('common.noResults')}
                </td>
              </tr>
            )}
            {data?.rows?.map((row, i) => (
              <tr key={i}>
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-2 text-gray-600">
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
