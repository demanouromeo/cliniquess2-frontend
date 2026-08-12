import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatFcfa } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, Badge, SearchInput, TableSkeleton } from '../../components/ui'

function MedicationForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({
    defaultValues: { code: '', name: '', form: '', unit: '', price: '', stock_quantity: '', low_stock_threshold: 10 },
  })

  const mutation = useMutation({
    mutationFn: (values) =>
      api.post('/medications', {
        ...values,
        price: Number(values.price),
        stock_quantity: Number(values.stock_quantity) || 0,
        low_stock_threshold: Number(values.low_stock_threshold) || 0,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('pharmacy.code')}>
        <TextInput {...register('code')} />
      </Field>
      <Field label={t('pharmacy.name')}>
        <TextInput {...register('name')} />
      </Field>
      <Field label={t('pharmacy.form')}>
        <TextInput {...register('form')} />
      </Field>
      <Field label={t('pharmacy.unit')}>
        <TextInput {...register('unit')} />
      </Field>
      <Field label={t('pharmacy.price')}>
        <TextInput type="number" {...register('price')} />
      </Field>
      <Field label={t('pharmacy.stock')}>
        <TextInput type="number" {...register('stock_quantity')} />
      </Field>
      <Field label={t('pharmacy.lowStockThreshold')}>
        <TextInput type="number" {...register('low_stock_threshold')} />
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

function StockMovementForm({ medication, onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { type: 'purchase_in', quantity: '', note: '' } })

  const mutation = useMutation({
    mutationFn: (values) =>
      api.post(`/medications/${medication.id}/stock-movements`, { ...values, quantity: Number(values.quantity) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medications'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('pharmacy.movementType')}>
        <Select {...register('type')}>
          <option value="purchase_in">{t('pharmacy.type.purchase_in')}</option>
          <option value="adjustment_in">{t('pharmacy.type.adjustment_in')}</option>
          <option value="adjustment_out">{t('pharmacy.type.adjustment_out')}</option>
        </Select>
      </Field>
      <Field label={t('pharmacy.quantity')}>
        <TextInput type="number" {...register('quantity')} />
      </Field>
      <Field label={t('pharmacy.note')}>
        <Textarea {...register('note')} />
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

export default function MedicationsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [movementMedication, setMovementMedication] = useState(null)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['medications', search],
    queryFn: () => api.get('/medications', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('pharmacy.title')}</h1>
        {can('pharmacy.manage') && <Button onClick={() => setShowModal(true)}>{t('pharmacy.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('pharmacy.code')}</th>
              <th className="px-4 py-2">{t('pharmacy.name')}</th>
              <th className="px-4 py-2 text-right">{t('pharmacy.price')}</th>
              <th className="px-4 py-2 text-right">{t('pharmacy.stock')}</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={5} />}
            {data?.data?.map((med) => (
              <tr key={med.id}>
                <td className="px-4 py-2 text-gray-600">{med.code}</td>
                <td className="px-4 py-2 font-medium text-gray-800">{med.name}</td>
                <td className="px-4 py-2 text-right text-gray-600">{formatFcfa(med.price)}</td>
                <td className="px-4 py-2 text-right">
                  <span className="mr-2 text-gray-600">{med.stock_quantity}</span>
                  {med.is_low_stock && <Badge tone="red">{t('pharmacy.lowStock')}</Badge>}
                </td>
                <td className="px-4 py-2 text-right">
                  {can('pharmacy.manage') && (
                    <button
                      type="button"
                      onClick={() => setMovementMedication(med)}
                      className="text-sm text-brand-green-700 hover:underline"
                    >
                      {t('pharmacy.stockMovement')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('pharmacy.new')}>
        <MedicationForm onClose={() => setShowModal(false)} />
      </Modal>

      <Modal
        open={Boolean(movementMedication)}
        onClose={() => setMovementMedication(null)}
        title={`${t('pharmacy.stockMovement')} — ${movementMedication?.name}`}
      >
        {movementMedication && (
          <StockMovementForm medication={movementMedication} onClose={() => setMovementMedication(null)} />
        )}
      </Modal>
    </div>
  )
}
