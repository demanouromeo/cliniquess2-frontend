import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Link } from 'react-router-dom'
import api, { extractErrorMessage } from '../../lib/api'
import { formatDate } from '../../lib/format'
import { useAuth } from '../../context/AuthContext'
import {
  Button,
  Field,
  Modal,
  TextInput,
  Select,
  Textarea,
  SearchInput,
  TableSkeleton,
  IconButton,
  PencilIcon,
} from '../../components/ui'
import AvatarUpload from '../../components/AvatarUpload'

const schema = z.object({
  first_name: z.string().min(1),
  last_name: z.string().min(1),
  sex: z.string().optional(),
  date_of_birth: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  csu_number: z.string().optional(),
  cnps_number: z.string().optional(),
  emergency_contact_name: z.string().optional(),
  emergency_contact_phone: z.string().optional(),
  allergies: z.string().optional(),
  medical_history: z.string().optional(),
})

function PatientForm({ patient, onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: patient || {} })

  const mutation = useMutation({
    mutationFn: (values) =>
      patient ? api.put(`/patients/${patient.id}`, values) : api.post('/patients', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('patients.firstName')} error={errors.first_name && 'required'}>
          <TextInput {...register('first_name')} />
        </Field>
        <Field label={t('patients.lastName')} error={errors.last_name && 'required'}>
          <TextInput {...register('last_name')} />
        </Field>
        <Field label={t('patients.sex')}>
          <Select {...register('sex')}>
            <option value="">—</option>
            <option value="M">{t('patients.male')}</option>
            <option value="F">{t('patients.female')}</option>
          </Select>
        </Field>
        <Field label={t('patients.dateOfBirth')}>
          <TextInput type="date" {...register('date_of_birth')} />
        </Field>
        <Field label={t('patients.phone')}>
          <TextInput {...register('phone')} />
        </Field>
        <Field label="Email">
          <TextInput type="email" {...register('email')} />
        </Field>
        <Field label={t('patients.csuNumber')}>
          <TextInput {...register('csu_number')} />
        </Field>
        <Field label={t('patients.cnpsNumber')}>
          <TextInput {...register('cnps_number')} />
        </Field>
        <Field label={t('patients.emergencyContactName')}>
          <TextInput {...register('emergency_contact_name')} />
        </Field>
        <Field label={t('patients.emergencyContactPhone')}>
          <TextInput {...register('emergency_contact_phone')} />
        </Field>
      </div>
      <Field label={t('patients.address')}>
        <Textarea {...register('address')} />
      </Field>
      <Field label={t('patients.allergies')}>
        <Textarea {...register('allergies')} />
      </Field>
      <Field label={t('patients.medicalHistory')}>
        <Textarea {...register('medical_history')} />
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

export default function PatientsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [search, setSearch] = useState('')
  const [modalPatient, setModalPatient] = useState(null)
  const [showModal, setShowModal] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['patients', search],
    queryFn: () => api.get('/patients', { params: { search } }).then((res) => res.data),
  })

  const openCreate = () => {
    setModalPatient(null)
    setShowModal(true)
  }

  const openEdit = (patient) => {
    setModalPatient(patient)
    setShowModal(true)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('patients.title')}</h1>
        {can('patients.manage') && <Button onClick={openCreate}>{t('patients.new')}</Button>}
      </div>

      <SearchInput
        placeholder={t('common.search')}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('patients.avatar')}</th>
              <th className="px-4 py-2">{t('patients.patientNumber')}</th>
              <th className="px-4 py-2">{t('patients.fullName')}</th>
              <th className="px-4 py-2">{t('patients.phone')}</th>
              <th className="px-4 py-2">{t('patients.dateOfBirth')}</th>
              <th className="px-4 py-2 text-right">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={6} />}
            {data?.data?.length === 0 && (
              <tr>
                <td className="px-4 py-3 text-gray-500" colSpan={6}>
                  {t('common.noResults')}
                </td>
              </tr>
            )}
            {data?.data?.map((patient) => (
              <tr key={patient.id}>
                <td className="px-4 py-2">
                  <AvatarUpload
                    kind="patient"
                    userId={patient.id}
                    avatarUrl={patient.avatar_url}
                    name={patient.full_name}
                    size="sm"
                    editable={can('patients.manage')}
                    invalidateKey={['patients', search]}
                  />
                </td>
                <td className="px-4 py-2 text-gray-600">{patient.patient_number}</td>
                <td className="px-4 py-2 font-medium text-gray-800">
                  <Link to={`/patients/${patient.id}`} className="hover:underline">
                    {patient.full_name}
                  </Link>
                </td>
                <td className="px-4 py-2 text-gray-600">{patient.phone || '—'}</td>
                <td className="px-4 py-2 text-gray-600">{formatDate(patient.date_of_birth)}</td>
                <td className="px-4 py-2 text-right">
                  {can('patients.manage') && (
                    <IconButton
                      icon={<PencilIcon />}
                      label={t('common.edit')}
                      variant="green"
                      onClick={() => openEdit(patient)}
                    />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={modalPatient ? modalPatient.full_name : t('patients.new')}
        wide
      >
        <PatientForm patient={modalPatient} onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
