import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

function ConsultationForm({ onClose }) {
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
  } = useForm({ defaultValues: { patient_id: null, doctor_id: '', visit_date: '', chief_complaint: '' } })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/consultations', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['consultations'] })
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
      <Field label={t('consultations.visitDate')}>
        <TextInput type="datetime-local" {...register('visit_date')} />
      </Field>
      <Field label={t('consultations.chiefComplaint')}>
        <Textarea {...register('chief_complaint')} />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label={t('consultations.temperature')}>
          <TextInput type="number" step="0.1" {...register('temperature_c')} />
        </Field>
        <Field label={t('consultations.bloodPressure')}>
          <TextInput placeholder="120/80" {...register('blood_pressure')} />
        </Field>
        <Field label={t('consultations.pulse')}>
          <TextInput type="number" {...register('pulse_bpm')} />
        </Field>
        <Field label={t('consultations.weight')}>
          <TextInput type="number" step="0.1" {...register('weight_kg')} />
        </Field>
      </div>

      <Field label={t('consultations.diagnosis')}>
        <Textarea {...register('diagnosis')} />
      </Field>
      <Field label={t('consultations.prescription')}>
        <Textarea {...register('prescription')} />
      </Field>
      <Field label={t('consultations.notes')}>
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

export default function ConsultationsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['consultations', search],
    queryFn: () => api.get('/consultations', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('consultations.title')}</h1>
        {can('consultations.manage') && <Button onClick={() => setShowModal(true)}>{t('consultations.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('consultations.visitDate')}</th>
              <th className="px-4 py-2">{t('appointments.patient')}</th>
              <th className="px-4 py-2">{t('appointments.doctor')}</th>
              <th className="px-4 py-2">{t('consultations.diagnosis')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={4} />}
            {data?.data?.length === 0 && (
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={4}>
                  {t('common.noResults')}
                </td>
              </tr>
            )}
            {data?.data?.map((c) => (
              <tr key={c.id}>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(c.visit_date)}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{c.patient?.full_name}</td>
                <td className="px-4 py-2 text-gray-600">{c.doctor?.name}</td>
                <td className="px-4 py-2 text-gray-600">{c.diagnosis || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('consultations.new')} wide>
        <ConsultationForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
