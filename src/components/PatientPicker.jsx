import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import api from '../lib/api'
import { TextInput } from './ui'

export default function PatientPicker({ value, onChange }) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const [selectedLabel, setSelectedLabel] = useState('')
  const [open, setOpen] = useState(false)

  const { data } = useQuery({
    queryKey: ['patients-picker', query],
    queryFn: () => api.get('/patients', { params: { search: query, per_page: 8 } }).then((res) => res.data),
    enabled: query.length > 0,
  })

  return (
    <div className="relative">
      <TextInput
        placeholder={t('common.search')}
        value={selectedLabel || query}
        onChange={(e) => {
          setSelectedLabel('')
          setQuery(e.target.value)
          setOpen(true)
          onChange(null)
        }}
        onFocus={() => setOpen(true)}
      />
      {value && !open && <input type="hidden" value={value} readOnly />}
      {open && query && (
        <div className="absolute z-10 mt-1 w-full rounded-md border border-gray-200 bg-white shadow-lg">
          {data?.data?.length ? (
            data.data.map((patient) => (
              <button
                type="button"
                key={patient.id}
                onClick={() => {
                  onChange(patient.id)
                  setSelectedLabel(`${patient.full_name} (${patient.patient_number})`)
                  setOpen(false)
                }}
                className="block w-full px-3 py-2 text-left text-sm hover:bg-brand-green-50"
              >
                {patient.full_name} — {patient.patient_number}
              </button>
            ))
          ) : (
            <div className="px-3 py-2 text-sm text-gray-500">{t('common.noResults')}</div>
          )}
        </div>
      )}
    </div>
  )
}
