import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

function AntenatalVisitForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: {
      patient_id: null,
      visit_date: '',
      gestational_age_weeks: '',
      weight_kg: '',
      blood_pressure: '',
      fundal_height_cm: '',
      fetal_heartbeat: '',
      next_visit_date: '',
      notes: '',
    },
  })

  const mutation = useMutation({
    mutationFn: (values) =>
      api.post('/antenatal-visits', {
        ...values,
        gestational_age_weeks: values.gestational_age_weeks ? Number(values.gestational_age_weeks) : null,
        weight_kg: values.weight_kg ? Number(values.weight_kg) : null,
        fundal_height_cm: values.fundal_height_cm ? Number(values.fundal_height_cm) : null,
        fetal_heartbeat: values.fetal_heartbeat || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['antenatal-visits'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('antenatalVisits.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('antenatalVisits.visitDate')}>
          <TextInput type="date" {...register('visit_date')} />
        </Field>
        <Field label={t('antenatalVisits.gestationalAge')}>
          <TextInput type="number" {...register('gestational_age_weeks')} />
        </Field>
        <Field label={t('antenatalVisits.weight')}>
          <TextInput type="number" step="0.1" {...register('weight_kg')} />
        </Field>
        <Field label={t('antenatalVisits.bloodPressure')}>
          <TextInput {...register('blood_pressure')} />
        </Field>
        <Field label={t('antenatalVisits.fundalHeight')}>
          <TextInput type="number" step="0.1" {...register('fundal_height_cm')} />
        </Field>
        <Field label={t('antenatalVisits.fetalHeartbeat')}>
          <Select {...register('fetal_heartbeat')}>
            <option value="">—</option>
            <option value="present">{t('antenatalVisits.heartbeat.present')}</option>
            <option value="absent">{t('antenatalVisits.heartbeat.absent')}</option>
            <option value="not_checked">{t('antenatalVisits.heartbeat.not_checked')}</option>
          </Select>
        </Field>
        <Field label={t('antenatalVisits.nextVisitDate')}>
          <TextInput type="date" {...register('next_visit_date')} />
        </Field>
      </div>
      <Field label={t('antenatalVisits.notes')}>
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

export default function AntenatalVisitsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['antenatal-visits', search],
    queryFn: () => api.get('/antenatal-visits', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('antenatalVisits.title')}</h1>
        {can('maternity.manage') && <Button onClick={() => setShowModal(true)}>{t('antenatalVisits.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('antenatalVisits.patient')}</th>
              <th className="px-4 py-2">{t('antenatalVisits.visitDate')}</th>
              <th className="px-4 py-2">{t('antenatalVisits.gestationalAge')}</th>
              <th className="px-4 py-2">{t('antenatalVisits.nextVisitDate')}</th>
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
            {data?.data?.map((visit) => (
              <tr key={visit.id}>
                <td className="px-4 py-2 font-medium text-gray-800">{visit.patient?.full_name}</td>
                <td className="px-4 py-2 text-gray-600">{formatDate(visit.visit_date)}</td>
                <td className="px-4 py-2 text-gray-600">{visit.gestational_age_weeks ?? '—'}</td>
                <td className="px-4 py-2 text-gray-600">{formatDate(visit.next_visit_date)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('antenatalVisits.new')}>
        <AntenatalVisitForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
