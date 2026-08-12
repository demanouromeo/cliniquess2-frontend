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

const statusTone = { ordered: 'gray', collected: 'yellow', completed: 'green', cancelled: 'red' }

function LabOrderForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: tests } = useQuery({
    queryKey: ['lab-tests'],
    queryFn: () => api.get('/lab-tests').then((res) => res.data),
  })

  const {
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { patient_id: null, lab_test_ids: [] } })

  const selectedIds = watch('lab_test_ids')

  const toggleTest = (id) => {
    const current = selectedIds || []
    setValue('lab_test_ids', current.includes(id) ? current.filter((x) => x !== id) : [...current, id])
  }

  const mutation = useMutation({
    mutationFn: (values) => api.post('/lab-orders', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lab-orders'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('laboratory.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>

      <Field label={t('laboratory.tests')}>
        <div className="max-h-56 space-y-1 overflow-y-auto rounded-md border border-gray-200 p-2">
          {tests?.data?.map((test) => (
            <label key={test.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={(selectedIds || []).includes(test.id)}
                onChange={() => toggleTest(test.id)}
              />
              {test.name}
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

export default function LabOrdersPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['lab-orders', search],
    queryFn: () => api.get('/lab-orders', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('laboratory.title')}</h1>
        <div className="flex items-center gap-3">
          {can('laboratory.manage') && (
            <Link to="/laboratory/tests" className="text-sm text-brand-green-700 hover:underline">
              {t('laboratory.catalog')}
            </Link>
          )}
          {can('laboratory.manage') && <Button onClick={() => setShowModal(true)}>{t('laboratory.new')}</Button>}
        </div>
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('laboratory.patient')}</th>
              <th className="px-4 py-2">{t('laboratory.tests')}</th>
              <th className="px-4 py-2">{t('laboratory.orderedAt')}</th>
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
                  <Link to={`/laboratory/${order.id}`} className="text-brand-green-700 hover:underline">
                    {order.patient?.full_name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{order.items?.length ?? '—'}</td>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(order.ordered_at)}</td>
                <td className="px-4 py-2">
                  <Badge tone={statusTone[order.status]}>{t(`laboratory.status.${order.status}`)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('laboratory.new')}>
        <LabOrderForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
