import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import api, { extractErrorMessage } from '../../lib/api'
import {
  Button,
  Field,
  Modal,
  TextInput,
  Select,
  Badge,
  SearchInput,
  TableSkeleton,
  IconButton,
  PencilIcon,
  TrashIcon,
  CheckCircleIcon,
  BanIcon,
} from '../../components/ui'
import AvatarUpload from '../../components/AvatarUpload'
import { useAuth } from '../../context/AuthContext'

function UserForm({ user, onClose }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [serverError, setServerError] = useState('')

  const { data: roles } = useQuery({
    queryKey: ['roles'],
    queryFn: () => api.get('/roles').then((res) => res.data),
  })

  const { register, handleSubmit, formState: { isSubmitting } } = useForm({
    defaultValues: user
      ? { name: user.name, email: user.email, phone: user.phone || '', role: user.roles?.[0] || '', password: '' }
      : { name: '', email: '', phone: '', role: '', password: '' },
  })

  const mutation = useMutation({
    mutationFn: (values) => {
      const payload = { ...values }
      if (user && !payload.password) delete payload.password
      return user ? api.put(`/users/${user.id}`, payload) : api.post('/users', payload)
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] })
      onClose()
    },
    onError: (error) => setServerError(extractErrorMessage(error, 'Error')),
  })

  return (
    <form onSubmit={handleSubmit((values) => mutation.mutate(values))} className="space-y-3">
      <Field label={t('users.name')}>
        <TextInput {...register('name')} />
      </Field>
      <Field label={t('users.email')}>
        <TextInput type="email" {...register('email')} />
      </Field>
      <Field label={t('patients.phone')}>
        <TextInput {...register('phone')} />
      </Field>
      <Field label={t('users.role')}>
        <Select {...register('role')}>
          <option value="">—</option>
          {roles?.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </Select>
      </Field>
      <Field label={user ? t('users.newPassword') : t('auth.password')}>
        <TextInput type="password" {...register('password')} />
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

export default function UsersPage() {
  const { t } = useTranslation()
  const { user: currentUser } = useAuth()
  const queryClient = useQueryClient()
  const [showModal, setShowModal] = useState(false)
  const [editingUser, setEditingUser] = useState(null)
  const [actionError, setActionError] = useState('')
  const [search, setSearch] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['users', search],
    queryFn: () => api.get('/users', { params: { search } }).then((res) => res.data),
  })

  const toggleActiveMutation = useMutation({
    mutationFn: (user) => api.post(`/users/${user.id}/${user.is_active ? 'deactivate' : 'activate'}`),
    onSuccess: () => {
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (error) => setActionError(extractErrorMessage(error, 'Error')),
  })

  const deleteMutation = useMutation({
    mutationFn: (user) => api.delete(`/users/${user.id}`),
    onSuccess: () => {
      setActionError('')
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (error) => setActionError(extractErrorMessage(error, 'Error')),
  })

  const openCreate = () => {
    setEditingUser(null)
    setShowModal(true)
  }

  const openEdit = (user) => {
    setEditingUser(user)
    setShowModal(true)
  }

  const handleDelete = (user) => {
    if (window.confirm(t('users.deleteConfirm', { name: user.name }))) {
      deleteMutation.mutate(user)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-gray-800">{t('users.title')}</h1>
        <Button onClick={openCreate}>{t('users.new')}</Button>
      </div>

      {actionError && <p className="text-sm text-red-600">{actionError}</p>}

      <SearchInput placeholder={t('common.search')} value={search} onChange={(e) => setSearch(e.target.value)} />

      <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
            <tr>
              <th className="px-4 py-2">{t('users.avatar')}</th>
              <th className="px-4 py-2">{t('users.name')}</th>
              <th className="px-4 py-2">{t('users.email')}</th>
              <th className="px-4 py-2">{t('users.role')}</th>
              <th className="px-4 py-2">{t('users.active')}</th>
              <th className="px-4 py-2 text-right">{t('common.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {isLoading && <TableSkeleton columns={6} />}
            {data?.data?.map((u) => (
              <tr key={u.id}>
                <td className="px-4 py-2">
                  <AvatarUpload userId={u.id} avatarUrl={u.avatar_url} name={u.name} size="sm" invalidateKey={['users', search]} />
                </td>
                <td className="px-4 py-2 font-medium text-gray-800">{u.name}</td>
                <td className="px-4 py-2 text-gray-600">{u.email}</td>
                <td className="px-4 py-2 text-gray-600">{u.roles?.join(', ')}</td>
                <td className="px-4 py-2">
                  <Badge tone={u.is_active ? 'green' : 'red'}>{u.is_active ? 'Oui' : 'Non'}</Badge>
                </td>
                <td className="px-4 py-2 text-right">
                  <div className="flex justify-end gap-1">
                    <IconButton
                      icon={<PencilIcon />}
                      label={t('common.edit')}
                      variant="green"
                      onClick={() => openEdit(u)}
                    />
                    {u.id !== currentUser?.id && (
                      <>
                        <IconButton
                          icon={u.is_active ? <BanIcon /> : <CheckCircleIcon />}
                          label={u.is_active ? t('users.deactivate') : t('users.activate')}
                          variant="blue"
                          onClick={() => toggleActiveMutation.mutate(u)}
                        />
                        <IconButton
                          icon={<TrashIcon />}
                          label={t('common.delete')}
                          variant="red"
                          onClick={() => handleDelete(u)}
                        />
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingUser ? editingUser.name : t('users.new')}
      >
        <UserForm user={editingUser} onClose={() => setShowModal(false)} />
      </Modal>
    </div>
  )
}
