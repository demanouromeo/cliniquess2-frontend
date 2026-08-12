import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatFcfa } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, SearchInput, TableSkeleton } from '../../components/ui'

function ImagingExamForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { code: '', name: '', modality: '', price: '' } })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/imaging-exams', { ...values, price: Number(values.price) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['imaging-exams'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('imaging.code')}>
        <TextInput {...register('code')} />
      </Field>
      <Field label={t('imaging.name')}>
        <TextInput {...register('name')} />
      </Field>
      <Field label={t('imaging.modality')}>
        <TextInput {...register('modality')} />
      </Field>
      <Field label={t('imaging.price')}>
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

export default function ImagingExamsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['imaging-exams', search],
    queryFn: () => api.get('/imaging-exams', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div>
        <Link to="/imaging" className="text-sm text-brand-green-700 hover:underline">
          ← {t('imaging.title')}
        </Link>
      </div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('imaging.catalog')}</h1>
        {can('imaging.manage') && <Button onClick={() => setShowModal(true)}>{t('common.add')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('imaging.code')}</th>
              <th className="px-4 py-2">{t('imaging.name')}</th>
              <th className="px-4 py-2">{t('imaging.modality')}</th>
              <th className="px-4 py-2 text-right">{t('imaging.price')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={4} />}
            {data?.data?.map((exam) => (
              <tr key={exam.id}>
                <td className="px-4 py-2 text-gray-600">{exam.code}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{exam.name}</td>
                <td className="px-4 py-2 text-gray-600">{exam.modality || '—'}</td>
                <td className="px-4 py-2 text-right text-gray-600">{formatFcfa(exam.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('common.add')}>
        <ImagingExamForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
