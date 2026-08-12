import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, Badge, SearchInput, TableSkeleton } from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

const outcomeTone = { live_birth: 'green', stillbirth: 'red', miscarriage: 'gray' }

function DeliveryForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: doctors } = useQuery({
    queryKey: ['staff', 'doctor'],
    queryFn: () => api.get('/staff', { params: { role: 'doctor' } }).then((res) => res.data),
  })

  const { register, handleSubmit, control } = useForm({
    defaultValues: {
      patient_id: null,
      delivery_date: '',
      mode: 'vaginal',
      outcome: 'live_birth',
      complications: '',
      attended_by: '',
      notes: '',
      newborns: [{ first_name: '', sex: 'male', birth_weight_grams: '', apgar_score_1min: '', apgar_score_5min: '', status: 'alive' }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'newborns' })

  const mutation = useMutation({
    mutationFn: (values) =>
      api.post('/deliveries', {
        ...values,
        attended_by: values.attended_by || null,
        newborns: values.newborns.map((n) => ({
          first_name: n.first_name || null,
          sex: n.sex,
          birth_weight_grams: n.birth_weight_grams ? Number(n.birth_weight_grams) : null,
          apgar_score_1min: n.apgar_score_1min ? Number(n.apgar_score_1min) : null,
          apgar_score_5min: n.apgar_score_5min ? Number(n.apgar_score_5min) : null,
          status: n.status,
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['deliveries'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('deliveries.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('deliveries.deliveryDate')}>
          <TextInput type="datetime-local" {...register('delivery_date')} />
        </Field>
        <Field label={t('deliveries.attendedBy')}>
          <Select {...register('attended_by')}>
            <option value="">—</option>
            {doctors?.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t('deliveries.mode')}>
          <Select {...register('mode')}>
            <option value="vaginal">{t('deliveries.mode_options.vaginal')}</option>
            <option value="c_section">{t('deliveries.mode_options.c_section')}</option>
            <option value="assisted">{t('deliveries.mode_options.assisted')}</option>
          </Select>
        </Field>
        <Field label={t('deliveries.outcome')}>
          <Select {...register('outcome')}>
            <option value="live_birth">{t('deliveries.outcome_options.live_birth')}</option>
            <option value="stillbirth">{t('deliveries.outcome_options.stillbirth')}</option>
            <option value="miscarriage">{t('deliveries.outcome_options.miscarriage')}</option>
          </Select>
        </Field>
      </div>
      <Field label={t('deliveries.complications')}>
        <Textarea {...register('complications')} />
      </Field>
      <Field label={t('deliveries.notes')}>
        <Textarea {...register('notes')} />
      </Field>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">{t('deliveries.newborns')}</span>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              append({ first_name: '', sex: 'male', birth_weight_grams: '', apgar_score_1min: '', apgar_score_5min: '', status: 'alive' })
            }
          >
            {t('deliveries.addNewborn')}
          </Button>
        </div>
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-12 gap-2">
            <TextInput
              className="col-span-3"
              placeholder={t('deliveries.newbornName')}
              {...register(`newborns.${index}.first_name`)}
            />
            <Select className="col-span-2" {...register(`newborns.${index}.sex`)}>
              <option value="male">{t('deliveries.male')}</option>
              <option value="female">{t('deliveries.female')}</option>
            </Select>
            <TextInput
              type="number"
              className="col-span-2"
              placeholder={t('deliveries.birthWeight')}
              {...register(`newborns.${index}.birth_weight_grams`)}
            />
            <TextInput
              type="number"
              className="col-span-1"
              placeholder={t('deliveries.apgar1')}
              {...register(`newborns.${index}.apgar_score_1min`)}
            />
            <TextInput
              type="number"
              className="col-span-1"
              placeholder={t('deliveries.apgar5')}
              {...register(`newborns.${index}.apgar_score_5min`)}
            />
            <Select className="col-span-2" {...register(`newborns.${index}.status`)}>
              <option value="alive">{t('deliveries.status_options.alive')}</option>
              <option value="deceased">{t('deliveries.status_options.deceased')}</option>
            </Select>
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

export default function DeliveriesPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['deliveries', search],
    queryFn: () => api.get('/deliveries', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('deliveries.title')}</h1>
        {can('maternity.manage') && <Button onClick={() => setShowModal(true)}>{t('deliveries.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('deliveries.patient')}</th>
              <th className="px-4 py-2">{t('deliveries.deliveryDate')}</th>
              <th className="px-4 py-2">{t('deliveries.mode')}</th>
              <th className="px-4 py-2">{t('deliveries.outcome')}</th>
              <th className="px-4 py-2">{t('deliveries.newborns')}</th>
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
            {data?.data?.map((delivery) => (
              <tr key={delivery.id}>
                <td className="px-4 py-2 font-medium text-gray-800">
                  <Link to={`/maternity/deliveries/${delivery.id}`} className="text-brand-green-700 hover:underline">
                    {delivery.patient?.full_name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(delivery.delivery_date)}</td>
                <td className="px-4 py-2 text-gray-600">{t(`deliveries.mode_options.${delivery.mode}`)}</td>
                <td className="px-4 py-2">
                  <Badge tone={outcomeTone[delivery.outcome]}>{t(`deliveries.outcome_options.${delivery.outcome}`)}</Badge>
                </td>
                <td className="px-4 py-2 text-gray-600">{delivery.newborns?.length ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('deliveries.new')} wide>
        <DeliveryForm onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
