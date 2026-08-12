import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { formatFcfa, formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Select, TextInput, Badge, DetailSkeleton } from '../../components/ui'

const statusTone = { unpaid: 'red', partial: 'yellow', paid: 'green', cancelled: 'gray' }

export default function InvoiceDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: invoice, isLoading } = useQuery({
    queryKey: ['invoices', id],
    queryFn: () => api.get(`/invoices/${id}`).then((res) => res.data.data),
  })

  const { register, handleSubmit, reset } = useForm({ defaultValues: { amount: '', method: 'cash', reference: '' } })

  const payMutation = useMutation({
    mutationFn: (values) =>
      api.post(`/invoices/${id}/payments`, { ...values, amount: Number(values.amount) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invoices', id] })
      reset({ amount: '', method: 'cash', reference: '' })
      setServerError('')
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  if (isLoading || !invoice) return <DetailSkeleton cards={2} />

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/billing" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{invoice.invoice_number}</h1>
            <p className="text-sm text-gray-500">{invoice.patient?.full_name}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={statusTone[invoice.status]}>{t(`billing.status.${invoice.status}`)}</Badge>
            <Button href={`/api/invoices/${id}/pdf`} variant="secondary">
              {t('billing.downloadPdf')}
            </Button>
          </div>
        </div>

        <table className="mb-4 w-full text-sm">
          <thead className="text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="py-1">{t('billing.description')}</th>
              <th className="py-1 text-right">{t('billing.quantity')}</th>
              <th className="py-1 text-right">{t('billing.unitPrice')}</th>
              <th className="py-1 text-right">{t('billing.total')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {invoice.items.map((item) => (
              <tr key={item.id}>
                <td className="py-1.5">{item.description}</td>
                <td className="py-1.5 text-right">{item.quantity}</td>
                <td className="py-1.5 text-right">{formatFcfa(item.unit_price)}</td>
                <td className="py-1.5 text-right">{formatFcfa(item.total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="space-y-1 border-t border-gray-100 pt-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Subtotal</span>
            <span>{formatFcfa(invoice.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Discount</span>
            <span>{formatFcfa(invoice.discount)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>{t('billing.total')}</span>
            <span>{formatFcfa(invoice.total)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">{t('billing.amountPaid')}</span>
            <span>{formatFcfa(invoice.amount_paid)}</span>
          </div>
          <div className="flex justify-between font-semibold text-brand-magenta-600">
            <span>{t('billing.balanceDue')}</span>
            <span>{formatFcfa(invoice.balance_due)}</span>
          </div>
        </div>
      </div>

      {can('payments.manage') && invoice.balance_due > 0 && (
        <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 font-medium text-gray-800">{t('billing.recordPayment')}</h2>
          <form
            onSubmit={handleSubmit((values) => payMutation.mutate(values))}
            className="grid grid-cols-3 items-end gap-3"
          >
            <Field label={t('billing.amount')}>
              <TextInput type="number" {...register('amount')} />
            </Field>
            <Field label={t('billing.method')}>
              <Select {...register('method')}>
                <option value="cash">{t('billing.cash')}</option>
                <option value="mtn_momo">MTN MoMo</option>
                <option value="orange_money">Orange Money</option>
                <option value="bank_card">Carte bancaire</option>
                <option value="insurance">Assurance</option>
              </Select>
            </Field>
            <Button type="submit" disabled={payMutation.isPending}>
              {t('common.save')}
            </Button>
          </form>
          {serverError && <p className="mt-2 text-sm text-red-600">{serverError}</p>}
        </div>
      )}

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-medium text-gray-800">{t('billing.recordPayment')} — history</h2>
        <ul className="divide-y divide-gray-100 text-sm">
          {invoice.payments.length === 0 && <li className="py-2 text-gray-500">{t('common.noResults')}</li>}
          {invoice.payments.map((p) => (
            <li key={p.id} className="flex justify-between py-2">
              <span>
                {formatFcfa(p.amount)} — {p.method}
              </span>
              <span className="text-gray-500">{formatDateTime(p.paid_at)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
