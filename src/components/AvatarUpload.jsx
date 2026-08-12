import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import api, { extractErrorMessage } from '../lib/api'

const INITIAL_COLORS = ['bg-brand-green-600', 'bg-brand-magenta-500', 'bg-brand-blue-500']

function initials(name) {
  if (!name) return '?'
  const parts = name.trim().split(/\s+/)
  return ((parts[0]?.[0] || '') + (parts[1]?.[0] || '')).toUpperCase()
}

export default function AvatarUpload({
  userId,
  avatarUrl,
  name,
  size = 'md',
  onUploaded,
  invalidateKey,
  kind = 'user',
  editable = true,
}) {
  const inputRef = useRef(null)
  const queryClient = useQueryClient()
  const [error, setError] = useState('')

  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-14 w-14 text-sm',
    lg: 'h-28 w-28 text-2xl',
  }
  const colorIndex = userId % INITIAL_COLORS.length
  const basePath = kind === 'patient' ? '/patients' : '/users'

  const mutation = useMutation({
    mutationFn: (file) => {
      const formData = new FormData()
      formData.append('avatar', file)
      return api.post(`${basePath}/${userId}/avatar`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
    },
    onSuccess: (res) => {
      setError('')
      if (invalidateKey) queryClient.invalidateQueries({ queryKey: invalidateKey })
      onUploaded?.(res.data.data)
    },
    onError: (err) => setError(extractErrorMessage(err, 'Erreur')),
  })

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    if (file) mutation.mutate(file)
    e.target.value = ''
  }

  if (!editable) {
    return (
      <div className={`overflow-hidden rounded-full ${sizes[size]} shrink-0`}>
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
        ) : (
          <span className={`flex h-full w-full items-center justify-center font-semibold text-white ${INITIAL_COLORS[colorIndex]}`}>
            {initials(name)}
          </span>
        )}
      </div>
    )
  }

  return (
    <div className="inline-flex flex-col items-center gap-1">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault()
          e.stopPropagation()
          inputRef.current?.click()
        }}
        className={`group relative overflow-hidden rounded-full ${sizes[size]} shrink-0`}
        title="Changer la photo"
      >
        {avatarUrl ? (
          <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
        ) : (
          <span className={`flex h-full w-full items-center justify-center font-semibold text-white ${INITIAL_COLORS[colorIndex]}`}>
            {initials(name)}
          </span>
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-[10px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100">
          {mutation.isPending ? '...' : 'Changer'}
        </span>
      </button>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleFileChange} />
      {error && <span className="max-w-[8rem] text-center text-[10px] text-red-600">{error}</span>}
    </div>
  )
}
