import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts'
import api from '../lib/api'
import { formatFcfa, formatDateTime } from '../lib/format'
import { Skeleton, PulseDivider, Eyebrow } from '../components/ui'

const COLORS = {
  green: '#17803f',
  magenta: '#c0389c',
  blue: '#2f6fed',
  red: '#dc2626',
  amber: '#f59e0b',
  gray: '#9ca3af',
}

const TONE_BORDER = {
  green: 'border-l-brand-green-600',
  magenta: 'border-l-brand-magenta-500',
  blue: 'border-l-brand-blue-500',
  neutral: 'border-l-gray-300',
}

const TONE_DOT = {
  green: 'bg-brand-green-600',
  magenta: 'bg-brand-magenta-500',
  blue: 'bg-brand-blue-500',
  neutral: 'bg-gray-300',
}

function StatCard({ label, value, tone = 'neutral', alert = false }) {
  return (
    <div
      className={`rounded-lg border border-l-4 p-4 shadow-sm ${
        alert ? 'border-red-200 border-l-red-500 bg-red-50' : `border-gray-200 ${TONE_BORDER[tone]} bg-white`
      }`}
    >
      <div className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{label}</div>
      <div className={`mt-1.5 text-2xl font-semibold tracking-tight tabular-nums ${alert ? 'text-red-700' : 'text-gray-800'}`}>
        {value}
      </div>
    </div>
  )
}

function ChartCard({ title, tone = 'neutral', children }) {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[tone]}`} aria-hidden="true" />
        <span className="text-sm font-medium text-gray-700">{title}</span>
      </div>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
  )
}

function StatCardSkeleton() {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <Skeleton className="h-3 w-20" />
      <Skeleton className="mt-2 h-6 w-14" />
    </div>
  )
}

function ChartCardSkeleton() {
  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
      <Skeleton className="mb-3 h-4 w-32" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

function formatMonth(ym) {
  if (!ym) return ''
  return new Intl.DateTimeFormat('fr-FR', { month: 'short', year: '2-digit' }).format(new Date(`${ym}-01`))
}

export default function DashboardPage() {
  const { t, i18n } = useTranslation()
  const today = new Intl.DateTimeFormat(i18n.language === 'en' ? 'en-US' : 'fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: () => api.get('/dashboard').then((res) => res.data),
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-xl font-semibold text-gray-800">{t('dashboard.title')}</h1>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ChartCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {Array.from({ length: 6 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <ChartCardSkeleton key={i} />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-gray-800">{t('dashboard.title')}</h1>
        <p className="mt-0.5 text-sm capitalize text-gray-500">{today}</p>
        <PulseDivider tone="green" className="mt-3 max-w-55" />
      </div>

      <div className="space-y-3">
        <Eyebrow tone="green">{t('dashboard.outpatientSection')}</Eyebrow>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-5">
          <StatCard tone="green" label={t('dashboard.patientsTotal')} value={data.patients_total} />
          <StatCard tone="green" label={t('dashboard.appointmentsToday')} value={data.appointments_today} />
          <StatCard tone="green" label={t('dashboard.appointmentsUpcoming')} value={data.appointments_upcoming} />
          <StatCard tone="green" label={t('dashboard.revenueToday')} value={formatFcfa(data.revenue_today)} />
          <StatCard tone="green" label={t('dashboard.invoicesUnpaid')} value={data.invoices_unpaid} />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <ChartCard tone="green" title={t('dashboard.charts.patientsMonthly')}>
            <LineChart data={data.charts.patients_monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickFormatter={formatMonth} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} width={30} />
              <Tooltip labelFormatter={formatMonth} />
              <Line type="monotone" dataKey="count" name={t('dashboard.patientsTotal')} stroke={COLORS.blue} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ChartCard>

          <ChartCard tone="green" title={t('dashboard.charts.revenueMonthly')}>
            <LineChart data={data.charts.revenue_monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickFormatter={formatMonth} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} width={45} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
              <Tooltip labelFormatter={formatMonth} formatter={(v) => formatFcfa(v)} />
              <Line type="monotone" dataKey="amount" name={t('dashboard.revenueToday')} stroke={COLORS.green} strokeWidth={2} dot={false} isAnimationActive={false} />
            </LineChart>
          </ChartCard>

          <ChartCard tone="green" title={t('dashboard.charts.appointmentsMonthly')}>
            <BarChart data={data.charts.appointments_monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickFormatter={formatMonth} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} width={30} />
              <Tooltip labelFormatter={formatMonth} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="completed" name={t('appointments.status.completed')} stackId="a" fill={COLORS.green} isAnimationActive={false} />
              <Bar dataKey="cancelled" name={t('appointments.status.cancelled')} stackId="a" fill={COLORS.red} isAnimationActive={false} />
              <Bar dataKey="no_show" name={t('appointments.status.no_show')} stackId="a" fill={COLORS.amber} isAnimationActive={false} />
              <Bar dataKey="scheduled" name={t('appointments.status.scheduled')} stackId="a" fill={COLORS.blue} isAnimationActive={false} />
            </BarChart>
          </ChartCard>
        </div>
      </div>

      <div className="space-y-3">
        <Eyebrow tone="neutral">{t('dashboard.inpatientSection')}</Eyebrow>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          <StatCard tone="magenta" label={t('dashboard.bedsOccupancy')} value={`${data.beds_occupied}/${data.beds_total}`} />
          <StatCard tone="magenta" label={t('dashboard.admissionsActive')} value={data.admissions_active} />
          <StatCard tone="magenta" label={t('dashboard.deliveriesThisMonth')} value={data.deliveries_this_month} />
          <StatCard tone="blue" label={t('dashboard.labOrdersPending')} value={data.lab_orders_pending} />
          <StatCard tone="blue" label={t('dashboard.imagingOrdersPending')} value={data.imaging_orders_pending} />
          <StatCard
            tone="blue"
            label={t('dashboard.medicationsLowStock')}
            value={data.medications_low_stock}
            alert={data.medications_low_stock > 0}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard tone="magenta" title={t('dashboard.charts.bedsByWard')}>
            <BarChart data={data.charts.beds_by_ward}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="ward" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} width={30} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="available" name={t('dashboard.charts.available')} fill={COLORS.green} isAnimationActive={false} />
              <Bar dataKey="occupied" name={t('dashboard.charts.occupied')} fill={COLORS.magenta} isAnimationActive={false} />
            </BarChart>
          </ChartCard>

          <ChartCard tone="magenta" title={t('dashboard.charts.admissionsDeliveries')}>
            <BarChart data={data.charts.admissions_deliveries_monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickFormatter={formatMonth} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} width={30} />
              <Tooltip labelFormatter={formatMonth} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="admissions" name={t('dashboard.charts.admissions')} fill={COLORS.blue} isAnimationActive={false} />
              <Bar dataKey="deliveries" name={t('dashboard.charts.deliveries')} fill={COLORS.magenta} isAnimationActive={false} />
            </BarChart>
          </ChartCard>

          <ChartCard tone="blue" title={t('dashboard.charts.labImaging')}>
            <BarChart data={data.charts.lab_imaging_monthly}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" tickFormatter={formatMonth} fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} width={30} />
              <Tooltip labelFormatter={formatMonth} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="lab_orders" name={t('dashboard.charts.labOrders')} fill={COLORS.green} isAnimationActive={false} />
              <Bar dataKey="imaging_orders" name={t('dashboard.charts.imagingOrders')} fill={COLORS.blue} isAnimationActive={false} />
            </BarChart>
          </ChartCard>

          <ChartCard tone="blue" title={t('dashboard.charts.medicationsStock')}>
            <BarChart data={data.charts.medications_stock} layout="vertical" margin={{ left: 24 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} fontSize={12} />
              <YAxis dataKey="name" type="category" fontSize={11} width={140} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="stock_quantity" name={t('dashboard.charts.stockQuantity')} fill={COLORS.blue} isAnimationActive={false} />
              <Bar dataKey="low_stock_threshold" name={t('dashboard.charts.lowStockThreshold')} fill={COLORS.gray} isAnimationActive={false} />
            </BarChart>
          </ChartCard>
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3 font-medium text-gray-700">
          {t('dashboard.nextAppointments')}
        </div>
        <ul className="divide-y divide-gray-100">
          {data.next_appointments.length === 0 && (
            <li className="px-4 py-3 text-sm text-gray-500">{t('common.noResults')}</li>
          )}
          {data.next_appointments.map((a) => (
            <li key={a.id} className="flex items-center justify-between px-4 py-3 text-sm">
              <div>
                <div className="font-medium text-gray-800">{a.patient_name}</div>
                <div className="text-gray-500">{a.doctor_name}</div>
              </div>
              <div className="text-gray-500">{formatDateTime(a.scheduled_at)}</div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
