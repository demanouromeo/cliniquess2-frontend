import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { z } from 'zod'
import { useAuth } from '../context/AuthContext'
import api, { extractErrorMessage } from '../lib/api'
import { Button, CameraIcon, EyeIcon, Field, LockIcon, LogoutIcon, Modal, PasswordInput, PencilIcon, TextInput } from './ui'

const INITIAL_COLORS = ['bg-brand-green-600', 'bg-brand-magenta-500', 'bg-brand-blue-500']

function initials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase()
}

const profileSchema = z.object({
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().optional(),
})

const passwordSchema = z
  .object({
    current_password: z.string().min(1),
    password: z.string().min(8),
    password_confirmation: z.string().min(1),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ['password_confirmation'],
    message: 'mismatch',
  })

function EditProfileModal({ open, onClose }) {
  const { t } = useTranslation()
  const { user, refreshUser } = useAuth()
  const [serverError, setServerError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    values: { name: user?.name || '', email: user?.email || '', phone: user?.phone || '' },
  })

  const onSubmit = async (data) => {
    setServerError('')
    try {
      await api.put('/me', data)
      await refreshUser()
      onClose()
    } catch (error) {
      setServerError(extractErrorMessage(error, t('profile.updateError')))
    }
  }

  const handleClose = () => {
    reset()
    setServerError('')
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title={t('profile.updateDetails')}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Field label={t('users.name')} error={errors.name && t('users.name')}>
          <TextInput {...register('name')} />
        </Field>
        <Field label={t('users.email')} error={errors.email && t('users.email')}>
          <TextInput type="email" {...register('email')} />
        </Field>
        <Field label={t('patients.phone')}>
          <TextInput {...register('phone')} />
        </Field>

        {serverError && <p className="text-sm text-red-600">{serverError}</p>}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={handleClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {t('common.save')}
          </Button>
        </div>
      </form>
    </Modal>
  )
}

function ChangePasswordModal({ open, onClose }) {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState('')
  const [success, setSuccess] = useState(false)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(passwordSchema) })

  const onSubmit = async (data) => {
    setServerError('')
    try {
      await api.put('/me/password', data)
      setSuccess(true)
      reset()
    } catch (error) {
      setServerError(extractErrorMessage(error, t('profile.changePasswordError')))
    }
  }

  const handleClose = () => {
    reset()
    setServerError('')
    setSuccess(false)
    onClose()
  }

  return (
    <Modal open={open} onClose={handleClose} title={t('profile.changePassword')}>
      {success ? (
        <div className="space-y-4">
          <p className="text-sm text-brand-green-700">{t('profile.changePasswordSuccess')}</p>
          <div className="flex justify-end">
            <Button type="button" onClick={handleClose}>
              {t('common.close')}
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label={t('profile.currentPassword')} error={errors.current_password && t('profile.currentPassword')}>
            <PasswordInput autoComplete="current-password" {...register('current_password')} />
          </Field>
          <Field label={t('auth.newPassword')} error={errors.password && t('auth.newPassword')}>
            <PasswordInput autoComplete="new-password" {...register('password')} />
          </Field>
          <Field label={t('auth.confirmPassword')} error={errors.password_confirmation && t('auth.passwordMismatch')}>
            <PasswordInput autoComplete="new-password" {...register('password_confirmation')} />
          </Field>

          {serverError && <p className="text-sm text-red-600">{serverError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={handleClose}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {t('common.save')}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  )
}

export default function ProfileMenu() {
  const { t } = useTranslation()
  const { user, logout, refreshUser } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const menuRef = useRef(null)
  const fileInputRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const handlePointer = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpen(false)
    }
    const handleKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handlePointer)
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('mousedown', handlePointer)
      document.removeEventListener('keydown', handleKey)
    }
  }, [open])

  const avatarMutation = useMutation({
    mutationFn: (file) => {
      const formData = new FormData()
      formData.append('avatar', file)
      return api.post(`/users/${user.id}/avatar`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: () => refreshUser(),
  })

  if (!user) return null

  const colorIndex = user.id % INITIAL_COLORS.length

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) avatarMutation.mutate(file)
    e.target.value = ''
  }

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const items = [
    {
      key: 'changePicture',
      icon: <CameraIcon />,
      label: t('profile.changePicture'),
      onClick: () => {
        setOpen(false)
        fileInputRef.current?.click()
      },
    },
    {
      key: 'viewDetails',
      icon: <EyeIcon />,
      label: t('profile.viewDetails'),
      onClick: () => {
        setOpen(false)
        navigate('/profile')
      },
    },
    {
      key: 'updateDetails',
      icon: <PencilIcon />,
      label: t('profile.updateDetails'),
      onClick: () => {
        setOpen(false)
        setEditOpen(true)
      },
    },
    {
      key: 'changePassword',
      icon: <LockIcon />,
      label: t('profile.changePassword'),
      onClick: () => {
        setOpen(false)
        setPasswordOpen(true)
      },
    },
    {
      key: 'logout',
      icon: <LogoutIcon />,
      label: t('common.logout'),
      onClick: () => {
        setOpen(false)
        handleLogout()
      },
      danger: true,
    },
  ]

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('profile.menuLabel')}
        className="flex items-center gap-2 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-green-500 focus-visible:ring-offset-2"
      >
        <div className="hidden text-right text-sm sm:block">
          <div className="font-medium text-gray-800">{user.name}</div>
          <div className="text-xs text-gray-500">{user.roles?.join(', ')}</div>
        </div>
        <span
          className={`relative inline-flex h-9 w-9 shrink-0 overflow-hidden rounded-full ring-2 ring-transparent transition-transform duration-200 ease-out hover:scale-110 hover:ring-brand-green-400 active:scale-95 ${
            open ? 'scale-110! ring-brand-green-500!' : ''
          }`}
        >
          {user.avatar_url ? (
            <img src={user.avatar_url} alt={user.name} className="h-full w-full object-cover" />
          ) : (
            <span className={`flex h-full w-full items-center justify-center text-xs font-semibold text-white ${INITIAL_COLORS[colorIndex]}`}>
              {initials(user.name)}
            </span>
          )}
        </span>
      </button>

      <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileChange} />

      {open && (
        <div
          role="menu"
          className="animate-dropdown-in absolute right-0 z-50 mt-2 w-64 origin-top-right rounded-lg border border-gray-200 bg-white py-1.5 shadow-lg"
        >
          <div className="border-b border-gray-100 px-3.5 py-2.5 sm:hidden">
            <div className="text-sm font-medium text-gray-800">{user.name}</div>
            <div className="text-xs text-gray-500">{user.roles?.join(', ')}</div>
          </div>
          {items.map((item) => (
            <button
              key={item.key}
              type="button"
              role="menuitem"
              onClick={item.onClick}
              className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left text-sm transition-colors ${
                item.danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <span className={item.danger ? 'text-red-500' : 'text-gray-400'}>{item.icon}</span>
              {item.label}
            </button>
          ))}
        </div>
      )}

      <EditProfileModal open={editOpen} onClose={() => setEditOpen(false)} />
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  )
}
