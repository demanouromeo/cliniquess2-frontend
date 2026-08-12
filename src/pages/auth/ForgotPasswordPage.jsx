import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import api, { ensureCsrfCookie, extractErrorMessage } from '../../lib/api'
import { Button, Field, TextInput } from '../../components/ui'
import logo from '../../assets/logo.png'

const schema = z.object({
  email: z.string().email(),
})

export default function ForgotPasswordPage() {
  const { t } = useTranslation()
  const [serverError, setServerError] = useState('')
  const [sent, setSent] = useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ email }) => {
    setServerError('')
    try {
      await ensureCsrfCookie()
      await api.post('/forgot-password', { email })
      setSent(true)
    } catch (error) {
      setServerError(extractErrorMessage(error, t('auth.loginError')))
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm rounded-lg bg-white p-8 shadow-lg">
        <div className="mb-6 flex flex-col items-center">
          <img src={logo} alt="" className="mb-3 h-16 w-16 rounded-full object-cover" />
          <h1 className="text-lg font-semibold text-gray-800">{t('auth.forgotPasswordTitle')}</h1>
        </div>

        {sent ? (
          <div className="space-y-4">
            <p className="text-sm text-gray-600">{t('auth.forgotPasswordSuccess')}</p>
            <Link to="/login" className="block text-center text-sm text-brand-green-700 hover:underline">
              {t('auth.backToLogin')}
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <p className="text-sm text-gray-600">{t('auth.forgotPasswordInstructions')}</p>

            <Field label={t('auth.email')} error={errors.email && t('auth.email')}>
              <TextInput type="email" autoComplete="username" {...register('email')} />
            </Field>

            {serverError && <p className="text-sm text-red-600">{serverError}</p>}

            <Button type="submit" disabled={isSubmitting} className="w-full justify-center">
              {t('auth.forgotPasswordButton')}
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
