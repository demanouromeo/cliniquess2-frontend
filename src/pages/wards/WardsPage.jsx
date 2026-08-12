import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { Button, Field, Modal, TextInput, Select, Textarea, Badge, SearchInput, TableSkeleton } from '../../components/ui'

const bedStatusTone = { available: 'green', occupied: 'magenta', maintenance: 'yellow', out_of_service: 'gray' }

function WardForm({ onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm({ defaultValues: { code: '', name: '', description: '' } })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/wards', values),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wards'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('wards.code')}>
        <TextInput {...register('code')} />
      </Field>
      <Field label={t('wards.name')}>
        <TextInput {...register('name')} />
      </Field>
      <Field label={t('wards.description')}>
        <Textarea {...register('description')} />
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

function BedRow({ bed, canManage }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const mutation = useMutation({
    mutationFn: (status) => api.put(`/beds/${bed.id}`, { status }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['wards'] }),
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <div className="flex items-center justify-between gap-2 py-1.5">
      <span className="text-sm font-medium text-gray-700">{bed.code}</span>
      {canManage ? (
        <Select
          className="w-40"
          value={bed.status}
          disabled={mutation.isPending}
          onChange={(e) => mutation.mutate(e.target.value)}
        >
          <option value="available">{t('wards.status.available')}</option>
          <option value="occupied">{t('wards.status.occupied')}</option>
          <option value="maintenance">{t('wards.status.maintenance')}</option>
          <option value="out_of_service">{t('wards.status.out_of_service')}</option>
        </Select>
      ) : (
        <Badge tone={bedStatusTone[bed.status]}>{t(`wards.status.${bed.status}`)}</Badge>
      )}
      {serverError && <p className="text-xs text-red-600">{serverError}</p>}
    </div>
  )
}

function BedsModal({ ward, onClose }) {
  const { t } = useTranslation()
  const { can } = useAuth()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')
  const canManage = can('wards.manage')

  const { register, handleSubmit, reset } = useForm({ defaultValues: { code: '' } })

  const mutation = useMutation({
    mutationFn: (values) => api.post('/beds', { ward_id: ward.id, code: values.code }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wards'] })
      reset({ code: '' })
      setServerError('')
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <Modal open={Boolean(ward)} onClose={onClose} title={`${t('wards.beds')} — ${ward?.name}`}>
      <div className="divide-y divide-gray-100">
        {ward?.beds?.length === 0 && <p className="py-2 text-sm text-gray-500">{t('common.noResults')}</p>}
        {ward?.beds?.map((bed) => (
          <BedRow key={bed.id} bed={bed} canManage={canManage} />
        ))}
      </div>

      {canManage && (
        <form
          onSubmit={handleSubmit((values) => mutation.mutate(values))}
          className="mt-4 flex items-end gap-2 border-t border-gray-100 pt-3"
        >
          <Field label={t('wards.bedCode')}>
            <TextInput {...register('code')} />
          </Field>
          <Button type="submit" disabled={mutation.isPending}>
            {t('wards.newBed')}
          </Button>
        </form>
      )}
      {serverError && <p className="mt-2 text-sm text-red-600">{serverError}</p>}
    </Modal>
  )
}

export default function WardsPage() {
  const { t } = useTranslation()
  const { can } = useAuth()
  const [showModal, setShowModal] = useState(false)
  const [bedsWard, setBedsWard] = useState(null)
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['wards', search],
    queryFn: () => api.get('/wards', { params: { search } }).then((res) => res.data),
  })

  const currentBedsWard = bedsWard ? data?.data?.find((w) => w.id === bedsWard.id) : null

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('wards.title')}</h1>
        {can('wards.manage') && <Button onClick={() => setShowModal(true)}>{t('wards.new')}</Button>}
      </div>

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-x-auto rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('wards.code')}</th>
              <th className="px-4 py-2">{t('wards.name')}</th>
              <th className="px-4 py-2">{t('wards.beds')}</th>
              <th className="px-4 py-2" />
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
            {data?.data?.map((ward) => {
              const available = ward.beds?.filter((b) => b.status === 'available').length || 0
              return (
                <tr key={ward.id}>
                  <td className="px-4 py-2 text-gray-600">{ward.code}</td>
                  <td className="px-4 py-2 font-medium text-gray-800">{ward.name}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {available}/{ward.beds?.length || 0}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <button
                      type="button"
                      onClick={() => setBedsWard(ward)}
                      className="text-sm text-brand-green-700 hover:underline"
                    >
                      {t('wards.manageBeds')}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <Modal open={showModal} onClose={() => setShowModal(false)} title={t('wards.new')}>
        <WardForm onClose={() => setShowModal(false)} />
      </Modal>

      <BedsModal ward={currentBedsWard} onClose={() => setBedsWard(null)} />
    </div>
  )
}
