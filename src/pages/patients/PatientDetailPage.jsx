import { useParams, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api from '../../lib/api'
import { formatDate, formatDateTime, formatFcfa } from '../../lib/format'
import { DetailSkeleton } from '../../components/ui'
import AvatarUpload from '../../components/AvatarUpload'
import { useAuth } from '../../context/AuthContext'

function InfoRow({ label, value }) {
  return (
    <div>
      <div className="text-xs uppercase text-gray-400">{label}</div>
      <div className="text-sm text-gray-800">{value || '—'}</div>
    </div>
  )
}

export default function PatientDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { can } = useAuth()
  const queryClient = useQueryClient()

  const { data: patient, isLoading } = useQuery({
    queryKey: ['patients', id],
    queryFn: () => api.get(`/patients/${id}`).then((res) => res.data.data),
  })

  const { data: appointments } = useQuery({
    queryKey: ['appointments', { patient_id: id }],
    queryFn: () => api.get('/appointments', { params: { patient_id: id } }).then((res) => res.data),
    enabled: Boolean(patient),
  })

  const { data: consultations } = useQuery({
    queryKey: ['consultations', { patient_id: id }],
    queryFn: () => api.get('/consultations', { params: { patient_id: id } }).then((res) => res.data),
    enabled: Boolean(patient),
  })

  const { data: invoices } = useQuery({
    queryKey: ['invoices', { patient_id: id }],
    queryFn: () => api.get('/invoices', { params: { patient_id: id } }).then((res) => res.data),
    enabled: Boolean(patient),
  })

  if (isLoading || !patient) return <DetailSkeleton cards={4} />

  return (
    <div className="max-w-3xl space-y-6">
      <Link to="/patients" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <AvatarUpload
              kind="patient"
              userId={patient.id}
              avatarUrl={patient.avatar_url}
              name={patient.full_name}
              size="lg"
              editable={can('patients.manage')}
              invalidateKey={['patients', id]}
              onUploaded={() => queryClient.invalidateQueries({ queryKey: ['patients', id] })}
            />
            <h1 className="text-lg font-semibold text-gray-800">{patient.full_name}</h1>
          </div>
          <span className="text-sm text-gray-500">{patient.patient_number}</span>
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          <InfoRow label={t('patients.sex')} value={patient.sex} />
          <InfoRow label={t('patients.dateOfBirth')} value={formatDate(patient.date_of_birth)} />
          <InfoRow label={t('patients.phone')} value={patient.phone} />
          <InfoRow label={t('patients.csuNumber')} value={patient.csu_number} />
          <InfoRow label={t('patients.cnpsNumber')} value={patient.cnps_number} />
          <InfoRow label={t('patients.emergencyContactName')} value={patient.emergency_contact_name} />
        </div>
        {patient.allergies && (
          <div className="mt-4">
            <InfoRow label={t('patients.allergies')} value={patient.allergies} />
          </div>
        )}
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3 font-medium text-gray-700">
          {t('appointments.title')}
        </div>
        <ul className="divide-y divide-gray-100 text-sm">
          {appointments?.data?.length === 0 && <li className="px-4 py-3 text-gray-500">{t('common.noResults')}</li>}
          {appointments?.data?.map((a) => (
            <li key={a.id} className="flex justify-between px-4 py-2">
              <span>{a.reason || '—'}</span>
              <span className="text-gray-500">{formatDateTime(a.scheduled_at)}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3 font-medium text-gray-700">
          {t('consultations.title')}
        </div>
        <ul className="divide-y divide-gray-100 text-sm">
          {consultations?.data?.length === 0 && <li className="px-4 py-3 text-gray-500">{t('common.noResults')}</li>}
          {consultations?.data?.map((c) => (
            <li key={c.id} className="px-4 py-2">
              <div className="flex justify-between">
                <span className="font-medium text-gray-800">{c.diagnosis || t('consultations.title')}</span>
                <span className="text-gray-500">{formatDateTime(c.visit_date)}</span>
              </div>
              {c.prescription && <div className="text-gray-500">Rx: {c.prescription}</div>}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-200 px-4 py-3 font-medium text-gray-700">{t('billing.title')}</div>
        <ul className="divide-y divide-gray-100 text-sm">
          {invoices?.data?.length === 0 && <li className="px-4 py-3 text-gray-500">{t('common.noResults')}</li>}
          {invoices?.data?.map((inv) => (
            <li key={inv.id} className="px-4 py-2">
              <Link to={`/billing/${inv.id}`} className="flex justify-between hover:underline">
                <span className="font-medium text-brand-green-700">{inv.invoice_number}</span>
                <span className="text-gray-500">
                  {formatFcfa(inv.total)} — {t(`billing.status.${inv.status}`)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
