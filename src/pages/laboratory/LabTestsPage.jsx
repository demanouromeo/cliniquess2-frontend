import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatFcfa } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, SearchInput, TableSkeleton } from '../../components/ui'

function LabTestForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: { code: '', name: '', sample_type: '', unit: '', reference_range: '', price: '' },
  })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/lab-tests', { ...values, price: Number(values.price) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['lab-tests'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('laboratory.code')}>
        <TextInput {...register('code')} />
      </Field>
      <Field label={t('laboratory.name')}>
        <TextInput {...register('name')} />
      </Field>
      <Field label={t('laboratory.sampleType')}>
        <TextInput {...register('sample_type')} />
      </Field>
      <Field label={t('laboratory.referenceRange')}>
        <TextInput {...register('reference_range')} />
      </Field>
      <Field label={t('laboratory.price')}>
        <TextInput type="number" {...register('price')} />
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

export default function LabTestsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['lab-tests', search],
    queryFn: () => api.get('/lab-tests', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div>
        <Link to="/laboratory" className="text-sm text-brand-green-700 hover:underline">
          ← {t('laboratory.title')}
        </Link>
      </div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('laboratory.catalog')}</h1>
        {can('laboratory.manage') && <Button onClick={() => setShowModal(true)}>{t('common.add')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('laboratory.code')}</th>
              <th className="px-4 py-2">{t('laboratory.name')}</th>
              <th className="px-4 py-2">{t('laboratory.sampleType')}</th>
              <th className="px-4 py-2 text-right">{t('laboratory.price')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={4} />}
            {data?.data?.map((test) => (
              <tr key={test.id}>
                <td className="px-4 py-2 text-gray-600">{test.code}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{test.name}</td>
                <td className="px-4 py-2 text-gray-600">{test.sample_type || '—'}</td>
                <td className="px-4 py-2 text-right text-gray-600">{formatFcfa(test.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('common.add')}>
        <LabTestForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
