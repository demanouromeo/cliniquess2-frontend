import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, Badge, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

const statusTone = { active: 'green', discharged: 'gray' }

function AdmissionForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: beds } = useQuery({
    queryKey: ['beds', 'available'],
    queryFn: () => api.get('/beds', { params: { status: 'available' } }).then((res) => res.data),
  })

  const { data: doctors } = useQuery({
    queryKey: ['staff', 'doctor'],
    queryFn: () => api.get('/staff', { params: { role: 'doctor' } }).then((res) => res.data),
  })

  const {
    register,
    handleSubmit,
    control,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: { patient_id: null, bed_id: '', admitting_doctor_id: '', reason: '', diagnosis: '' },
  })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/admissions', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admissions'] })
      queryClient.invalidateQueries({ queryKey: ['beds'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('admissions.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>
      <Field label={t('admissions.bed')}>
        <Select {...register('bed_id')}>
          <option value="">—</option>
          {beds?.data?.map((bed) => (
            <option key={bed.id} value={bed.id}>
              {bed.code} ({bed.ward?.name})
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t('admissions.admittingDoctor')}>
        <Select {...register('admitting_doctor_id')}>
          <option value="">—</option>
          {doctors?.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={t('admissions.reason')}>
        <TextInput {...register('reason')} />
      </Field>
      <Field label={t('admissions.diagnosis')}>
        <Textarea {...register('diagnosis')} />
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

export default function AdmissionsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['admissions', search],
    queryFn: () => api.get('/admissions', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('admissions.title')}</h1>
        {can('admissions.manage') && <Button onClick={() => setShowModal(true)}>{t('admissions.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('admissions.patient')}</th>
              <th className="px-4 py-2">{t('admissions.bed')}</th>
              <th className="px-4 py-2">{t('admissions.admittedAt')}</th>
              <th className="px-4 py-2">{t('common.status')}</th>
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
            {data?.data?.map((admission) => (
              <tr key={admission.id}>
                <td className="px-4 py-2 font-medium text-gray-800">
                  <Link to={`/admissions/${admission.id}`} className="text-brand-green-700 hover:underline">
                    {admission.patient?.full_name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">
                  {admission.bed?.code} ({admission.bed?.ward?.name})
                </td>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(admission.admitted_at)}</td>
                <td className="px-4 py-2">
                  <Badge tone={statusTone[admission.status]}>{t(`admissions.status.${admission.status}`)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('admissions.new')}>
        <AdmissionForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
