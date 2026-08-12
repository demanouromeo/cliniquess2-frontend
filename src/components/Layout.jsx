import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useAuth } from '../context/AuthContext'
import AvatarUpload from './AvatarUpload'
import logo from '../assets/logo.png'

const navItems = [
  { to: '/', label: 'nav.dashboard', end: true, family: 'neutral' },
  { to: '/patients', label: 'nav.patients', permission: 'patients.view', family: 'green' },
  { to: '/appointments', label: 'nav.appointments', permission: 'appointments.view', family: 'green' },
  { to: '/consultations', label: 'nav.consultations', permission: 'consultations.view', family: 'green' },
  { to: '/admissions', label: 'nav.admissions', permission: 'admissions.view', family: 'magenta' },
  { to: '/wards', label: 'nav.wards', family: 'magenta' },
  { to: '/maternity/antenatal', label: 'nav.antenatalVisits', permission: 'maternity.view', family: 'magenta' },
  { to: '/maternity/deliveries', label: 'nav.deliveries', permission: 'maternity.view', family: 'magenta' },
  { to: '/laboratory', label: 'nav.laboratory', permission: 'laboratory.view', family: 'blue' },
  { to: '/imaging', label: 'nav.imaging', permission: 'imaging.view', family: 'blue' },
  { to: '/pharmacy', label: 'nav.pharmacy', permission: 'pharmacy.view', family: 'blue' },
  { to: '/prescriptions', label: 'nav.prescriptions', permission: 'prescriptions.view', family: 'blue' },
  { to: '/services', label: 'nav.services', family: 'green' },
  { to: '/billing', label: 'nav.billing', permission: 'invoices.view', family: 'green' },
  { to: '/reports', label: 'nav.reports', permission: 'reports.view', family: 'neutral' },
  { to: '/users', label: 'nav.users', permission: 'users.manage', family: 'neutral' },
]

const FAMILY_ACTIVE_BORDER = {
  green: 'border-l-white',
  magenta: 'border-l-brand-magenta-500',
  blue: 'border-l-brand-blue-500',
  neutral: 'border-l-white/50',
}

function LanguageSwitcher() {
  const { i18n } = useTranslation()

  const setLang = (lang) => {
    i18n.changeLanguage(lang)
    localStorage.setItem('lang', lang)
  }

  return (
    <div className="flex items-center gap-1 text-sm">
      <button
        type="button"
        onClick={() => setLang('fr')}
        className={`rounded px-2 py-1 ${i18n.language === 'fr' ? 'bg-brand-green-100 font-semibold text-brand-green-700' : 'text-gray-500'}`}
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => setLang('en')}
        className={`rounded px-2 py-1 ${i18n.language === 'en' ? 'bg-brand-green-100 font-semibold text-brand-green-700' : 'text-gray-500'}`}
      >
        EN
      </button>
    </div>
  )
}

export default function Layout() {
  const { t } = useTranslation()
  const { user, logout, can, refreshUser } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="flex w-60 shrink-0 flex-col bg-brand-green-700 text-white">
        <div className="flex items-center gap-2 px-4 py-5">
          <img src={logo} alt="" className="h-9 w-9 rounded-full bg-white object-cover" />
          <span className="text-sm font-semibold leading-tight tracking-tight">{t('app.name')}</span>
        </div>
        <nav className="flex-1 space-y-0.5 px-2">
          {navItems
            .filter((item) => !item.permission || can(item.permission))
            .map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `block rounded-md border-l-4 px-2.5 py-2 text-sm transition-colors ${
                    isActive
                      ? `${FAMILY_ACTIVE_BORDER[item.family]} bg-white/10 font-medium text-white`
                      : 'border-l-transparent text-green-50/90 hover:bg-white/10'
                  }`
                }
              >
                {t(item.label)}
              </NavLink>
            ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-gray-200 bg-white px-6 py-3">
          <LanguageSwitcher />
          <div className="flex items-center gap-4">
            <NavLink to="/profile" className="flex items-center gap-2">
              <div className="text-right text-sm">
                <div className="font-medium text-gray-800">{user?.name}</div>
                <div className="text-xs text-gray-500">{user?.roles?.join(', ')}</div>
              </div>
              {user && <AvatarUpload userId={user.id} avatarUrl={user.avatar_url} name={user.name} size="sm" onUploaded={refreshUser} />}
            </NavLink>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-md border border-gray-300 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100"
            >
              {t('common.logout')}
            </button>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
