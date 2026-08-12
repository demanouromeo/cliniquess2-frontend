import { useTranslation } from 'react-i18next'
import { useAuth } from '../../context/AuthContext'
import AvatarUpload from '../../components/AvatarUpload'
import { Badge } from '../../components/ui'

export default function ProfilePage() {
  const { t } = useTranslation()
  const { user, refreshUser } = useAuth()

  if (!user) return null

  return (
    <div className="max-w-lg space-y-4">
      <h1 className="text-xl font-semibold text-gray-800">{t('profile.title')}</h1>

      <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-5">
          <AvatarUpload
            userId={user.id}
            avatarUrl={user.avatar_url}
            name={user.name}
            size="lg"
            onUploaded={refreshUser}
          />
          <div>
            <div className="text-lg font-semibold text-gray-800">{user.name}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {user.roles?.map((r) => (
                <Badge key={r} tone="green">
                  {r}
                </Badge>
              ))}
            </div>
          </div>
        </div>

        <dl className="mt-6 space-y-3 text-sm">
          <div className="flex justify-between border-t border-gray-100 pt-3">
            <dt className="text-gray-500">{t('users.email')}</dt>
            <dd className="text-gray-800">{user.email}</dd>
          </div>
          <div className="flex justify-between border-t border-gray-100 pt-3">
            <dt className="text-gray-500">{t('patients.phone')}</dt>
            <dd className="text-gray-800">{user.phone || '—'}</dd>
          </div>
        </dl>

        <p className="mt-6 text-xs text-gray-400">{t('profile.changePhotoHint')}</p>
      </div>
    </div>
  )
}
