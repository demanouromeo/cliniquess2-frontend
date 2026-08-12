import { useParams, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { Badge, DetailSkeleton } from '../../components/ui'

const outcomeTone = { live_birth: 'green', stillbirth: 'red', miscarriage: 'gray' }
const newbornStatusTone = { alive: 'green', deceased: 'red' }

export default function DeliveryDetailPage() {
  const { t } = useTranslation()
  const { id } = useParams()

  const { data: delivery, isLoading } = useQuery({
    queryKey: ['deliveries', id],
    queryFn: () => api.get(`/deliveries/${id}`).then((res) => res.data.data),
  })

  if (isLoading || !delivery) return <DetailSkeleton />

  return (
    <div className="max-w-2xl space-y-6">
      <Link to="/maternity/deliveries" className="text-sm text-brand-green-700 hover:underline">
        ← {t('common.back')}
      </Link>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold text-gray-800">{delivery.patient?.full_name}</h1>
            <p className="text-sm text-gray-500">{formatDateTime(delivery.delivery_date)}</p>
          </div>
          <Badge tone={outcomeTone[delivery.outcome]}>{t(`deliveries.outcome_options.${delivery.outcome}`)}</Badge>
        </div>

        <dl className="space-y-1 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('deliveries.mode')}</dt>
            <dd>{t(`deliveries.mode_options.${delivery.mode}`)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('deliveries.attendedBy')}</dt>
            <dd>{delivery.attended_by?.name || '—'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-500">{t('deliveries.complications')}</dt>
            <dd>{delivery.complications || '—'}</dd>
          </div>
          <div className="pt-1">
            <dt className="text-gray-500">{t('deliveries.notes')}</dt>
            <dd className="mt-1">{delivery.notes || '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm">
        <h2 className="mb-3 font-medium text-gray-800">{t('deliveries.newborns')}</h2>
        <ul className="divide-y divide-gray-100 text-sm">
          {delivery.newborns.length === 0 && <li className="py-2 text-gray-500">{t('common.noResults')}</li>}
          {delivery.newborns.map((newborn) => (
            <li key={newborn.id} className="flex items-center justify-between py-2">
              <div>
                <p className="font-medium text-gray-800">{newborn.first_name || t(`deliveries.${newborn.sex}`)}</p>
                <p className="text-xs text-gray-500">
                  {t(`deliveries.${newborn.sex}`)}
                  {newborn.birth_weight_grams ? ` — ${newborn.birth_weight_grams} g` : ''}
                  {newborn.apgar_score_1min || newborn.apgar_score_5min
                    ? ` — Apgar ${newborn.apgar_score_1min ?? '—'}/${newborn.apgar_score_5min ?? '—'}`
                    : ''}
                </p>
              </div>
              <Badge tone={newbornStatusTone[newborn.status]}>{t(`deliveries.status_options.${newborn.status}`)}</Badge>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
