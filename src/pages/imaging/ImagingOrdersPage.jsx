import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, Controller } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, Badge, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

const statusTone = { ordered: 'gray', completed: 'green', cancelled: 'red' }

function ImagingOrderForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: exams } = useQuery({
    queryKey: ['imaging-exams'],
    queryFn: () => api.get('/imaging-exams').then((res) => res.data),
  })

  const {
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { patient_id: null, imaging_exam_ids: [] } })

  const selectedIds = watch('imaging_exam_ids')

  const toggleExam = (id) => {
    const current = selectedIds || []
    setValue('imaging_exam_ids', current.includes(id) ? current.filter((x) => x !== id) : [...current, id])
  }

  const mutation = useMutation({
    mutationFn: (values) => api.post('/imaging-orders', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imaging-orders'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('imaging.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>

      <Field label={t('imaging.exams')}>
        <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-gray-200 p-2">
          {exams?.data?.map((exam) => (
            <label key={exam.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={(selectedIds || []).includes(exam.id)}
                onChange={() => toggleExam(exam.id)}
              />
              {exam.name}
            </label>
          ))}
        </div>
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

export default function ImagingOrdersPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['imaging-orders', search],
    queryFn: () => api.get('/imaging-orders', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('imaging.title')}</h1>
        <div className="flex items-center gap-3">
          {can('imaging.manage') && (
            <Link to="/imaging/exams" className="text-sm text-brand-green-700 hover:underline">
              {t('imaging.catalog')}
            </Link>
          )}
          {can('imaging.manage') && <Button onClick={() => setShowModal(true)}>{t('imaging.new')}</Button>}
        </div>
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('imaging.patient')}</th>
              <th className="px-4 py-2">{t('imaging.exams')}</th>
              <th className="px-4 py-2">{t('imaging.orderedAt')}</th>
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
            {data?.data?.map((order) => (
              <tr key={order.id}>
                <td className="px-4 py-2 font-medium text-gray-800">
                  <Link to={`/imaging/${order.id}`} className="text-brand-green-700 hover:underline">
                    {order.patient?.full_name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{order.items?.length ?? '—'}</td>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(order.ordered_at)}</td>
                <td className="px-4 py-2">
                  <Badge tone={statusTone[order.status]}>{t(`imaging.status.${order.status}`)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('imaging.new')}>
        <ImagingOrderForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
