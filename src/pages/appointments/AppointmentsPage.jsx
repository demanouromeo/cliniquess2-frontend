import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, Badge, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

const statusTone = {
  scheduled: 'gray',
  confirmed: 'green',
  completed: 'green',
  cancelled: 'red',
  no_show: 'yellow',
}

function AppointmentForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: doctors } = useQuery({
    queryKey: ['staff', 'doctor'],
    queryFn: () => api.get('/staff', { params: { role: 'doctor' } }).then((res) => res.data),
  })

  const {
    register,
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { patient_id: null, doctor_id: '', scheduled_at: '', reason: '', notes: '' } })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/appointments', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('appointments.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>
      <Field label={t('appointments.doctor')}>
        <Select {...register('doctor_id')}>
          <option value="">—</option>
          {doctors?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t('appointments.scheduledAt')}>
        <TextInput type="datetime-local" {...register('scheduled_at')} />
      </Field>
      <Field label={t('appointments.reason')}>
        <TextInput {...register('reason')} />
      </Field>
      <Field label={t('appointments.notes')}>
        <Textarea {...register('notes')} />
      </Field>

      {serverError && <p className="text-sm text-red-600">{serverError}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {t('common.save')}
        </Button>
      </div>
    </form>
  )
}

export default function AppointmentsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['appointments', search],
    queryFn: () => api.get('/appointments', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('appointments.title')}</h1>
        {can('appointments.manage') && <Button onClick={() => setShowModal(true)}>{t('appointments.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('appointments.scheduledAt')}</th>
              <th className="px-4 py-2">{t('appointments.patient')}</th>
              <th className="px-4 py-2">{t('appointments.doctor')}</th>
              <th className="px-4 py-2">{t('appointments.reason')}</th>
              <th className="px-4 py-2">{t('common.status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={5} />}
            {data?.data?.length === 0 && (
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={5}>
                  {t('common.noResults')}
                </td>
              </tr>
            )}
            {data?.data?.map((a) => (
              <tr key={a.id}>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(a.scheduled_at)}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{a.patient?.full_name}</td>
                <td className="px-4 py-2 text-gray-600">{a.doctor?.name}</td>
                <td className="px-4 py-2 text-gray-600">{a.reason || '—'}</td>
                <td className="px-4 py-2">
                  <Badge tone={statusTone[a.status] || 'gray'}>{t(`appointments.status.${a.status}`)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('appointments.new')}>
        <AppointmentForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
