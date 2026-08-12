import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Textarea, Badge, DetailSkeleton } from '../../components/ui'

const statusTone = { active: 'green', discharged: 'gray' }

export default function AdmissionDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [noteError, setNoteError] = useState('')
  const [dischargeError, setDischargeError] = useState('')

  const { data: admission, isLoading } = useQuery({
    queryKey: ['admissions', id],
    queryFn: () => api.get(`/admissions/${id}`).then((res) => res.data.data),
  })

  const noteForm = useForm({ defaultValues: { note: '' } })
  const dischargeForm = useForm({ defaultValues: { discharge_summary: '' } })

  const noteMutation = useMutation({
    mutationFn: (values) => api.post(`/admissions/${id}/notes`, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions', id] })
      noteForm.reset({ note: '' })
      setNoteError('')
    },
    onError: (error) => setNoteError(extractErrorMessage(error, 'Error')),
  })

  const dischargeMutation = useMutation({
    mutationFn: (values) => api.post(`/admissions/${id}/discharge`, values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions', id] })
      queryClient.invalidateQueries({ queryKey: ['beds'] })
      setDischargeError('')
    },
    onError: (error) => setDischargeError(extractErrorMessage(error, 'Error')),
  })

  if (isLoading || !admission) return <DetailSkeleton cards={2} />

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/admissions" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{admission.patient?.full_name}</h1>
            <p className="text-sm text-gray-500">
              {admission.bed?.code} ({admission.bed?.ward?.name})
            </p>
          </div>
          <Badge tone={statusTone[admission.status]}>{t(`admissions.status.${admission.status}`)}</Badge>
        </div>

        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('admissions.admittingDoctor')}</dt>
            <dd>{admission.admitting_doctor?.name || '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('admissions.reason')}</dt>
            <dd>{admission.reason || '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('admissions.diagnosis')}</dt>
            <dd>{admission.diagnosis || '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('admissions.admittedAt')}</dt>
            <dd>{formatDateTime(admission.admitted_at)}</dd>
          </div>
          {admission.status === 'discharged' && (
            <>
              <div className="flex justify-between">
                <dt className="text-gray-500">{t('admissions.dischargedAt')}</dt>
                <dd>{formatDateTime(admission.discharged_at)}</dd>
              </div>
              <div className="pt-1">
                <dt className="text-gray-500">{t('admissions.dischargeSummary')}</dt>
                <dd className="mt-1">{admission.discharge_summary}</dd>
              </div>
            </>
          )}
        </dl>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-medium text-gray-800">{t('admissions.notes')}</h2>
        <ul className="mb-3 divide-y divide-gray-100 text-sm">
          {admission.notes.length === 0 && <li className="py-2 text-gray-500">{t('common.noResults')}</li>}
          {admission.notes.map((n) => (
            <li key={n.id} className="py-2">
              <p>{n.note}</p>
              <p className="text-xs text-gray-500">
                {n.author?.name} — {formatDateTime(n.created_at)}
              </p>
            </li>
          ))}
        </ul>

        {can('admissions.manage') && (
          <form
            onSubmit={noteForm.handleSubmit((values) => noteMutation.mutate(values))}
            className="flex items-end gap-2 border-t border-gray-100 pt-3"
          >
            <Field label={t('admissions.note')}>
              <Textarea {...noteForm.register('note')} />
            </Field>
            <Button type="submit" disabled={noteMutation.isPending}>
              {t('admissions.addNote')}
            </Button>
          </form>
        )}
        {noteError && <p className="mt-2 text-sm text-red-600">{noteError}</p>}
      </div>

      {can('admissions.manage') && admission.status === 'active' && (
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-medium text-gray-800">{t('admissions.discharge')}</h2>
          <form onSubmit={dischargeForm.handleSubmit((values) => dischargeMutation.mutate(values))} className="space-y-3">
            <Field label={t('admissions.dischargeSummary')}>
              <Textarea {...dischargeForm.register('discharge_summary')} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" variant="magenta" disabled={dischargeMutation.isPending}>
                {t('admissions.discharge')}
              </Button>
            </div>
          </form>
          {dischargeError && <p className="mt-2 text-sm text-red-600">{dischargeError}</p>}
        </div>
      )}
    </div>
  )
}
