import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatFcfa } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, SearchInput, TableSkeleton } from '../../components/ui'

function ServiceForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { code: '', name: '', category: '', price: '' } })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/services', { ...values, price: Number(values.price) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('services.code')}>
        <TextInput {...register('code')} />
      </Field>
      <Field label={t('services.name')}>
        <TextInput {...register('name')} />
      </Field>
      <Field label={t('services.category')}>
        <TextInput {...register('category')} />
      </Field>
      <Field label={t('services.price')}>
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

export default function ServicesPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['services', search],
    queryFn: () => api.get('/services', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('services.title')}</h1>
        {can('services.manage') && <Button onClick={() => setShowModal(true)}>{t('services.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('services.code')}</th>
              <th className="px-4 py-2">{t('services.name')}</th>
              <th className="px-4 py-2">{t('services.category')}</th>
              <th className="px-4 py-2 text-right">{t('services.price')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={4} />}
            {data?.data?.map((s) => (
              <tr key={s.id}>
                <td className="px-4 py-2 text-gray-600">{s.code}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{s.name}</td>
                <td className="px-4 py-2 text-gray-600">{s.category || '—'}</td>
                <td className="px-4 py-2 text-right text-gray-600">{formatFcfa(s.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('services.new')}>
        <ServiceForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
