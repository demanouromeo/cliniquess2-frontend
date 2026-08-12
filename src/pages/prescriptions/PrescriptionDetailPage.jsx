import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, TextInput, Badge, DetailSkeleton } from '../../components/ui'

const statusTone = { pending: 'gray', partially_dispensed: 'yellow', dispensed: 'green', cancelled: 'red' }

export default function PrescriptionDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [toDispense, setToDispense] = useState({})
  const [serverError, setServerError] = useState('')

  const { data: prescription, isLoading } = useQuery({
    queryKey: ['prescriptions', id],
    queryFn: () => api.get(`/prescriptions/${id}`).then((res) => res.data.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['prescriptions', id] })
    queryClient.invalidateQueries({ queryKey: ['prescriptions'] })
    queryClient.invalidateQueries({ queryKey: ['medications'] })
  }

  const cancelMutation = useMutation({
    mutationFn: () => api.post(`/prescriptions/${id}/cancel`),
    onSuccess: invalidate,
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  const dispenseMutation = useMutation({
    mutationFn: (items) => api.post(`/prescriptions/${id}/dispense`, { items }),
    onSuccess: () => {
      invalidate()
      setToDispense({})
      setServerError('')
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  const submitDispense = () => {
    const items = Object.entries(toDispense)
      .filter(([, qty]) => Number(qty) > 0)
      .map(([itemId, qty]) => ({ id: Number(itemId), quantity: Number(qty) }))
    if (items.length > 0) dispenseMutation.mutate(items)
  }

  if (isLoading || !prescription) return <DetailSkeleton cards={1} />

  const canDispense = can('prescriptions.manage') && !['dispensed', 'cancelled'].includes(prescription.status)

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/prescriptions" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{prescription.patient?.full_name}</h1>
            <p className="text-sm text-gray-500">{formatDateTime(prescription.prescribed_at)}</p>
          </div>
          <Badge tone={statusTone[prescription.status]}>{t(`prescriptions.status.${prescription.status}`)}</Badge>
        </div>

        {can('prescriptions.manage') && !['dispensed', 'cancelled'].includes(prescription.status) && (
          <div className="mb-4">
            <Button variant="danger" onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
              {t('prescriptions.cancel')}
            </Button>
          </div>
        )}

        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="py-1">{t('prescriptions.medication')}</th>
              <th className="py-1">{t('prescriptions.dosage')}</th>
              <th className="py-1 text-right">{t('prescriptions.quantityPrescribed')}</th>
              <th className="py-1 text-right">{t('prescriptions.quantityRemaining')}</th>
              {canDispense && <th className="py-1 text-right">{t('prescriptions.quantityToDispense')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {prescription.items.map((item) => (
              <tr key={item.id}>
                <td className="py-1.5">{item.medication?.name}</td>
                <td className="py-1.5 text-gray-600">{item.dosage || '—'}</td>
                <td className="py-1.5 text-right">{item.quantity_prescribed}</td>
                <td className="py-1.5 text-right">{item.quantity_remaining}</td>
                {canDispense && (
                  <td className="py-1.5 text-right">
                    {item.quantity_remaining > 0 && (
                      <TextInput
                        type="number"
                        className="w-20 text-right"
                        min="0"
                        max={item.quantity_remaining}
                        value={toDispense[item.id] || ''}
                        onChange={(e) => setToDispense((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      />
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {canDispense && (
          <div className="mt-4 flex justify-end">
            <Button onClick={submitDispense} disabled={dispenseMutation.isPending}>
              {t('prescriptions.dispense')}
            </Button>
          </div>
        )}
        {serverError && <p className="mt-2 text-sm text-red-600">{serverError}</p>}
      </div>
    </div>
  )
}
