import { useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuth } from '../context/AuthContext'
import { extractErrorMessage } from '../lib/api'
import { Button, Field, TextInput, PasswordInput, Checkbox } from '../components/ui'
import logo from '../assets/logo.png'
// TODO: these are unlicensed Alamy stock comps (visible watermarks) copied from illustration/
// for placeholder purposes only — replace with the clinic's own photos or licensed stock
// before any real deployment.
import slideConsultation from '../assets/illustrations/consultation.jpg'
import slideHospitalisation from '../assets/illustrations/hospitalisation.png'
import slideMaternite from '../assets/illustrations/maternite.jpg'
import slideBlocOperatoire from '../assets/illustrations/bloc-operatoire.jpg'
import slidePrelevement from '../assets/illustrations/prelevement.jpg'
import slideScanner from '../assets/illustrations/scanner.jpg'
import slidePerfusion from '../assets/illustrations/perfusion.jpg'
import slidePharmacie from '../assets/illustrations/pharmacie.jpg'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  remember: z.boolean().optional(),
})

const BACKGROUND_SLIDES = [
  slideConsultation,
  slideHospitalisation,
  slideMaternite,
  slideBlocOperatoire,
  slidePrelevement,
  slideScanner,
  slidePerfusion,
  slidePharmacie,
]

export default function LoginPage() {
  const { t } = useTranslation()
  const { login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [serverError, setServerError] = useState('')
  const resetSuccess = searchParams.get('reset') === 'success'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema) })

  const onSubmit = async ({ email, password, remember }) => {
    setServerError('')
    try {
      await login(email, password, remember)
      navigate('/')
    } catch (error) {
      setServerError(extractErrorMessage(error, t('auth.loginError')))
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-brand-green-700 px-4">
      <div className="absolute inset-0" aria-hidden="true">
        {BACKGROUND_SLIDES.map((src, i) => (
          <img
            key={src}
            src={src}
            alt=""
            className="login-bg-slide absolute inset-0 h-full w-full object-cover"
            style={{ animationDelay: `${-(i * 6)}s` }}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-br from-brand-green-700/90 via-brand-blue-600/70 to-brand-magenta-600/80" />
      </div>

      <div className="relative z-10 w-full max-w-sm rounded-lg bg-white p-8 shadow-lg">
        <div className="mb-6 flex flex-col items-center">
          <img src={logo} alt="" className="mb-3 h-16 w-16 rounded-full object-cover" />
          <h1 className="text-lg font-semibold text-gray-800">{t('app.name')}</h1>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Field label={t('auth.email')} error={errors.email && t('auth.email')}>
            <TextInput type="email" autoComplete="username" {...register('email')} />
          </Field>
          <Field label={t('auth.password')} error={errors.password && t('auth.password')}>
            <PasswordInput autoComplete="current-password" {...register('password')} />
          </Field>

          <div className="flex items-center justify-between">
            <Checkbox label={t('auth.rememberMe')} {...register('remember')} />
            <Link to="/forgot-password" className="text-sm text-brand-green-700 hover:underline">
              {t('auth.forgotPasswordLink')}
            </Link>
          </div>

          {resetSuccess && <p className="text-sm text-green-700">{t('auth.resetPasswordSuccess')}</p>}
          {serverError && <p className="text-sm text-red-600">{serverError}</p>}

          <Button type="submit" disabled={isSubmitting} className="w-full justify-center">
            {t('auth.loginButton')}
          </Button>
        </form>
      </div>
    </div>
  )
}
