import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatFcfa } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Badge, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

const statusTone = { unpaid: 'red', partial: 'yellow', paid: 'green', cancelled: 'gray' }

function InvoiceForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: services } = useQuery({
    queryKey: ['services'],
    queryFn: () => api.get('/services').then((res) => res.data),
  })

  const { register, handleSubmit, control, watch, setValue } = useForm({
    defaultValues: {
      patient_id: null,
      discount: 0,
      items: [{ service_id: '', description: '', quantity: 1, unit_price: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = watch('items')
  const discount = watch('discount') || 0
  const subtotal = items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unit_price) || 0), 0)
  const total = Math.max(0, subtotal - Number(discount || 0))

  const mutation = useMutation({
    mutationFn: (values) =>
      api.post('/invoices', {
        ...values,
        discount: Number(values.discount) || 0,
        items: values.items.map((i) => ({
          service_id: i.service_id || null,
          description: i.description,
          quantity: Number(i.quantity),
          unit_price: Number(i.unit_price),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  const applyService = (index, serviceId) => {
    const service = services?.data?.find((s) => String(s.id) === String(serviceId))
    if (service) {
      setValue(`items.${index}.description`, service.name)
      setValue(`items.${index}.unit_price`, service.price)
    }
  }

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('billing.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">{t('billing.items')}</span>
          <Button
            type="button"
            variant="secondary"
            onClick={() => append({ service_id: '', description: '', quantity: 1, unit_price: 0 })}
          >
            {t('billing.addItem')}
          </Button>
        </div>
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-12 gap-2">
            <Select
              className="col-span-3"
              {...register(`items.${index}.service_id`)}
              onChange={(e) => {
                register(`items.${index}.service_id`).onChange(e)
                applyService(index, e.target.value)
              }}
            >
              <option value="">—</option>
              {services?.data?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </Select>
            <TextInput
              className="col-span-4"
              placeholder={t('billing.description')}
              {...register(`items.${index}.description`)}
            />
            <TextInput
              type="number"
              className="col-span-2"
              placeholder={t('billing.quantity')}
              {...register(`items.${index}.quantity`)}
            />
            <TextInput
              type="number"
              className="col-span-2"
              placeholder={t('billing.unitPrice')}
              {...register(`items.${index}.unit_price`)}
            />
            <button
              type="button"
              onClick={() => fields.length > 1 && remove(index)}
              className="col-span-1 text-gray-400 hover:text-red-600"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <Field label={t('billing.total') + ' (discount)'}>
        <TextInput type="number" {...register('discount')} />
      </Field>

      <div className="rounded-md bg-gray-50 p-3 text-sm">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatFcfa(subtotal)}</span>
        </div>
        <div className="flex justify-between font-semibold">
          <span>{t('billing.total')}</span>
          <span>{formatFcfa(total)}</span>
        </div>
      </div>

      {serverError && <p className="text-sm text-red-600">{serverError}</p>}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button type="submit">{t('common.save')}</Button>
      </div>
    </form>
  )
}

export default function InvoicesPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['invoices', search],
    queryFn: () => api.get('/invoices', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('billing.title')}</h1>
        {can('invoices.manage') && <Button onClick={() => setShowModal(true)}>{t('billing.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('billing.invoiceNumber')}</th>
              <th className="px-4 py-2">{t('billing.patient')}</th>
              <th className="px-4 py-2 text-right">{t('billing.total')}</th>
              <th className="px-4 py-2 text-right">{t('billing.balanceDue')}</th>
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
            {data?.data?.map((inv) => (
              <tr key={inv.id}>
                <td className="px-4 py-2 text-gray-600">
                  <Link to={`/billing/${inv.id}`} className="font-medium text-brand-green-700 hover:underline">
                    {inv.invoice_number}
                  </Link>
                </td>
                <td className="px-4 py-2 font-medium text-gray-800">{inv.patient?.full_name}</td>
                <td className="px-4 py-2 text-right text-gray-600">{formatFcfa(inv.total)}</td>
                <td className="px-4 py-2 text-right text-gray-600">{formatFcfa(inv.balance_due)}</td>
                <td className="px-4 py-2">
                  <Badge tone={statusTone[inv.status]}>{t(`billing.status.${inv.status}`)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('billing.new')} wide>
        <InvoiceForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
