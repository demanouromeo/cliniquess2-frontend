import { useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Textarea, Badge, DetailSkeleton } from '../../components/ui'

const statusTone = { ordered: 'gray', completed: 'green', cancelled: 'red' }

function ResultForm({ orderId, item, onSaved }) {
  const { t } = useTranslation()
  const [reportText, setReportText] = useState(item.report_text || '')
  const [file, setFile] = useState(null)
  const [error, setError] = useState('')

  const mutation = useMutation({
    mutationFn: () => {
      const formData = new FormData()
      formData.append('item_id', item.id)
      formData.append('report_text', reportText || '')
      if (file) formData.append('attachment', file)
      return api.post(`/imaging-orders/${orderId}/results`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => {
      onSaved()
      setError('')
    },
    onError: (err) => setError(extractErrorMessage(err, 'Error')),
  })

  return (
    <div className="space-y-2 rounded-md bg-gray-50 p-3">
      <Textarea
        placeholder={t('imaging.reportText')}
        value={reportText}
        onChange={(e) => setReportText(e.target.value)}
      />
      <input type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={(e) => setFile(e.target.files?.[0] || null)} />
      <div className="flex justify-end">
        <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
          {t('imaging.enterResults')}
        </Button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  )
}

export default function ImagingOrderDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: order, isLoading } = useQuery({
    queryKey: ['imaging-orders', id],
    queryFn: () => api.get(`/imaging-orders/${id}`).then((res) => res.data.data),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['imaging-orders', id] })
    queryClient.invalidateQueries({ queryKey: ['imaging-orders'] })
  }

  const cancelMutation = useMutation({
    mutationFn: () => api.post(`/imaging-orders/${id}/cancel`),
    onSuccess: invalidate,
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  if (isLoading || !order) return <DetailSkeleton cards={1} />

  const canEnterResults = can('imaging.manage') && !['completed', 'cancelled'].includes(order.status)

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/imaging" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{order.patient?.full_name}</h1>
            <p className="text-sm text-gray-500">{formatDateTime(order.ordered_at)}</p>
          </div>
          <Badge tone={statusTone[order.status]}>{t(`imaging.status.${order.status}`)}</Badge>
        </div>

        {can('imaging.manage') && !['completed', 'cancelled'].includes(order.status) && (
          <div className="mb-4">
            <Button variant="danger" onClick={() => cancelMutation.mutate()} disabled={cancelMutation.isPending}>
              {t('imaging.cancel')}
            </Button>
          </div>
        )}

        <div className="space-y-4">
          {order.items.map((item) => (
            <div key={item.id} className="border-t border-gray-100 pt-3 first:border-t-0 first:pt-0">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-medium text-gray-800">{item.imaging_exam?.name}</span>
                {item.attachment_url && (
                  <a
                    href={item.attachment_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm text-brand-green-700 hover:underline"
                  >
                    {t('imaging.viewAttachment')}
                  </a>
                )}
              </div>
              {item.report_text && <p className="mb-2 text-sm text-gray-600">{item.report_text}</p>}
              {canEnterResults && <ResultForm orderId={id} item={item} onSaved={invalidate} />}
            </div>
          ))}
        </div>

        {serverError && <p className="mt-2 text-sm text-red-600">{serverError}</p>}
      </div>
    </div>
  )
}
