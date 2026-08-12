import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import api, { ensureCsrfCookie, extractErrorMessage } from '../../lib/api'
import { Button, Field, PasswordInput } from '../../components/ui'
import logo from '../../assets/logo.png'

const schema = z
  .object({
    password: z.string().min(8),
    password_confirmation: z.string().min(1),
  })
  .refine((data) => data.password === data.password_confirmation, {
    path: ['password_confirmation'],
    message: 'mismatch',
  })

export default function ResetPasswordPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const email = searchParams.get('email')
  const [serverError, setServerError] = useState('')

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ password, password_confirmation }) => {
    setServerError('')
    try {
      await ensureCsrfCookie()
      await api.post('/reset-password', { token, email, password, password_confirmation })
      navigate('/login?reset=success')
    } catch (error) {
      setServerError(extractErrorMessage(error, t('auth.resetPasswordError')))
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-lg">
        <div className="mb-6 flex flex-col items-center">
          <img src={logo} alt="" className="mb-3 h-16 w-16 rounded-full object-cover" />
          <h1 className="text-lg font-semibold text-gray-800">{t('auth.resetPasswordTitle')}</h1>
        </div>

        {!token || !email ? (
          <div className="space-y-4">
            <p className="text-sm text-red-600">{t('auth.resetPasswordInvalidLink')}</p>
            <Link to="/forgot-password" className="block text-center text-sm text-brand-green-700 hover:underline">
              {t('auth.forgotPasswordLink')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Field label={t('auth.newPassword')} error={errors.password && t('auth.newPassword')}>
              <PasswordInput autoComplete="new-password" {...register('password')} />
            </Field>
            <Field
              label={t('auth.confirmPassword')}
              error={errors.password_confirmation && t('auth.passwordMismatch')}
            >
              <PasswordInput autoComplete="new-password" {...register('password_confirmation')} />
            </Field>

            {serverError && <p className="text-sm text-red-600">{serverError}</p>}

            <Button type="submit" disabled={isSubmitting} className="w-full justify-center">
              {t('auth.resetPasswordButton')}
            </Button>

            <Link to="/login" className="block text-center text-sm text-brand-green-700 hover:underline">
              {t('auth.backToLogin')}
            </Link>
          </form>
        )}
      </div>
    </div>
  )
}
