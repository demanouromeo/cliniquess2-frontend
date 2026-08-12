import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm, useFieldArray, Controller } from 'react-hook-form'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDateTime } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import {
  Button,
  Field,
  Modal,
  TextInput,
  Select,
  Textarea,
  Badge,
  SearchInput,
  TableSkeleton,
  IconButton,
  EyeIcon,
} from '../../components/ui'
import PatientPicker from '../../components/PatientPicker'

const statusTone = { pending: 'gray', partially_dispensed: 'yellow', dispensed: 'green', cancelled: 'red' }

function PrescriptionForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: medications } = useQuery({
    queryKey: ['medications'],
    queryFn: () => api.get('/medications').then((res) => res.data),
  })

  const { register, handleSubmit, control } = useForm({
    defaultValues: {
      patient_id: null,
      notes: '',
      items: [{ medication_id: '', dosage: '', quantity_prescribed: 1 }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })

  const mutation = useMutation({
    mutationFn: (values) =>
      api.post('/prescriptions', {
        ...values,
        items: values.items.map((i) => ({
          medication_id: i.medication_id,
          dosage: i.dosage,
          quantity_prescribed: Number(i.quantity_prescribed),
        })),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['prescriptions'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('prescriptions.patient')}>
        <Controller
          control={control}
          name="patient_id"
          render={({ field }) => <PatientPicker value={field.value} onChange={field.onChange} />}
        />
      </Field>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-700">{t('prescriptions.items')}</span>
          <Button
            type="button"
            variant="secondary"
            onClick={() => append({ medication_id: '', dosage: '', quantity_prescribed: 1 })}
          >
            {t('prescriptions.addItem')}
          </Button>
        </div>
        {fields.map((field, index) => (
          <div key={field.id} className="grid grid-cols-12 gap-2">
            <Select className="col-span-5" {...register(`items.${index}.medication_id`)}>
              <option value="">—</option>
              {medications?.data?.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </Select>
            <TextInput
              className="col-span-4"
              placeholder={t('prescriptions.dosage')}
              {...register(`items.${index}.dosage`)}
            />
            <TextInput
              type="number"
              className="col-span-2"
              placeholder={t('prescriptions.quantity')}
              {...register(`items.${index}.quantity_prescribed`)}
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

      <Field label={t('prescriptions.notes')}>
        <Textarea {...register('notes')} />
      </Field>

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

function PrescriptionMedicationsModal({ prescription, onClose }) {
  const { t } = useTranslation()

  return (
    <Modal open={Boolean(prescription)} onClose={onClose} title={prescription?.patient?.full_name}>
      <ul className="divide-y divide-gray-100 text-sm">
        {prescription?.items?.length === 0 && <li className="py-2 text-gray-500">{t('common.noResults')}</li>}
        {prescription?.items?.map((item) => (
          <li key={item.id} className="py-2">
            <div className="flex items-center justify-between">
              <span className="font-medium text-gray-800">{item.medication?.name}</span>
              <span className="text-gray-500">
                {t('prescriptions.quantity')}: {item.quantity_prescribed}
              </span>
            </div>
            {item.dosage && <div className="text-gray-500">{item.dosage}</div>}
          </li>
        ))}
      </ul>
    </Modal>
  )
}

export default function PrescriptionsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [viewingPrescription, setViewingPrescription] = useState(null)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['prescriptions', search],
    queryFn: () => api.get('/prescriptions', { params: { search } }).then((res) => res.data),
  })

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('prescriptions.title')}</h1>
        {can('prescriptions.manage') && <Button onClick={() => setShowModal(true)}>{t('prescriptions.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('prescriptions.patient')}</th>
              <th className="px-4 py-2">{t('prescriptions.items')}</th>
              <th className="px-4 py-2">{t('prescriptions.prescribedAt')}</th>
              <th className="px-4 py-2">{t('common.status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={4} />}
            {data?.data?.length === 0 && (
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={4}>
                  {t('common.noResults')}
                </td>
              </tr>
            )}
            {data?.data?.map((prescription) => (
              <tr key={prescription.id}>
                <td className="px-4 py-2 font-medium text-gray-800">
                  <Link to={`/prescriptions/${prescription.id}`} className="text-brand-green-700 hover:underline">
                    {prescription.patient?.full_name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">
                  <div className="flex items-center gap-1">
                    <span>{prescription.items?.length ?? '—'}</span>
                    <IconButton
                      icon={<EyeIcon />}
                      label={t('prescriptions.viewMedications')}
                      onClick={() => setViewingPrescription(prescription)}
                    />
                  </div>
                </td>
                <td className="px-4 py-2 text-gray-600">{formatDateTime(prescription.prescribed_at)}</td>
                <td className="px-4 py-2">
                  <Badge tone={statusTone[prescription.status]}>{t(`prescriptions.status.${prescription.status}`)}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('prescriptions.new')} wide>
        <PrescriptionForm onClose={() => setShowModal(false)} />
      </Modal>

      <PrescriptionMedicationsModal prescription={viewingPrescription} onClose={() => setViewingPrescription(null)} />
    </div>
  )
}
