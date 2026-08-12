import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Select, TextInput, Badge, DetailSkeleton } from '../../components/ui'

const statusTone = { ordered: 'gray', collected: 'yellow', completed: 'green', cancelled: 'red' }

export default function LabOrderDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [results, setResults] = useState({})
  const [serverError, setServerError] = useState('')

  const { data: order, isLoading } = useQuery({
    queryKey: ['lab-orders', id],
    queryFn: () => api.get(`/lab-orders/${id}`).then((res) => res.data.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['lab-orders', id] })
    queryClient.invalidateQueries({ queryKey: ['lab-orders'] })
  }

  const collectMutation = useMutation({
    mutationFn: () => api.post(`/lab-orders/${id}/collect`),
    onSuccess: invalidate,
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  const cancelMutation = useMutation({
    mutationFn: () => api.post(`/lab-orders/${id}/cancel`),
    onSuccess: invalidate,
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  const resultsMutation = useMutation({
    mutationFn: (items) => api.post(`/lab-orders/${id}/results`, { items }),
    onSuccess: () => {
      invalidate()
      setResults({})
      setServerError('')
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  const updateResult = (itemId, field, value) => {
    setResults((prev) => ({ ...prev, [itemId]: { ...prev[itemId], [field]: value } }))
  }

  const submitResults = () => {
    const items = order.items
      .filter((item) => results[item.id]?.result_value)
      .map((item) => ({ id: item.id, ...results[item.id] }))
    if (items.length > 0) resultsMutation.mutate(items)
  }

  if (isLoading || !order) return <DetailSkeleton cards={1} />

  const canEnterResults = can('laboratory.manage') && ['ordered', 'collected'].includes(order.status)

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/laboratory" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{order.patient?.full_name}</h1>
            <p className="text-sm text-gray-500">{formatDateTime(order.ordered_at)}</p>
          </div>
          <Badge tone={statusTone[order.status]}>{t(`laboratory.status.${order.status}`)}</Badge>
        </div>

        {can('laboratory.manage') && (
          <div className="mb-4 flex gap-2">
            {order.status === 'ordered' && (
              <Button variant="secondary" onClick={() => collectMutation.mutate()} disabled={collectMutation.isPending}>
                {t('laboratory.collect')}
              </Button>
            )}
            {!['completed', 'cancelled'].includes(order.status) && (
              <Button variant="danger" onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
                {t('laboratory.cancel')}
              </Button>
            )}
          </div>
        )}

        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="py-1">{t('laboratory.name')}</th>
              <th className="py-1">{t('laboratory.referenceRange')}</th>
              <th className="py-1">{t('laboratory.resultValue')}</th>
              {canEnterResults && <th className="py-1">{t('laboratory.resultFlag')}</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {order.items.map((item) => (
              <tr key={item.id}>
                <td className="py-1.5">{item.lab_test?.name}</td>
                <td className="py-1.5 text-gray-500">{item.lab_test?.reference_range || '—'}</td>
                <td className="py-1.5">
                  {canEnterResults ? (
                    <TextInput
                      className="w-28"
                      defaultValue={item.result_value || ''}
                      onChange={(e) => updateResult(item.id, 'result_value', e.target.value)}
                    />
                  ) : (
                    item.result_value || '—'
                  )}
                </td>
                {canEnterResults && (
                  <td className="py-1.5">
                    <Select
                      className="w-28"
                      defaultValue={item.result_flag || ''}
                      onChange={(e) => updateResult(item.id, 'result_flag', e.target.value)}
                    >
                      <option value="">—</option>
                      <option value="normal">{t('laboratory.flag.normal')}</option>
                      <option value="abnormal">{t('laboratory.flag.abnormal')}</option>
                    </Select>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {canEnterResults && (
          <div className="mt-4 flex justify-end">
            <Button onClick={submitResults} disabled={resultsMutation.isPending}>
              {t('laboratory.enterResults')}
            </Button>
          </div>
        )}
        {serverError && <p className="mt-2 text-sm text-red-600">{serverError}</p>}
      </div>
    </div>
  )
}
