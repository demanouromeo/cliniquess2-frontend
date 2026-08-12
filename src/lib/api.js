import axios from 'axios'

// In dev, the Vite proxy makes /api and /sanctum same-origin (see vite.config.js),
// so a relative baseURL works. In production the frontend (cliniquess.dmsacad.com)
// and backend (dmsacad.com/cliniquess-backend) are different origins, so
// VITE_API_URL must be an absolute URL and cookies/CSRF must be sent cross-origin.
const apiUrl = import.meta.env.VITE_API_URL || '/api'
const apiOrigin = apiUrl.replace(/\/api\/?$/, '')

const api = axios.create({
  baseURL: apiUrl,
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
})

export async function ensureCsrfCookie() {
  await axios.get(`${apiOrigin}/sanctum/csrf-cookie`, { withCredentials: true, withXSRFToken: true })
}

export function extractErrorMessage(error, fallback) {
  const data = error?.response?.data
  if (!data) return fallback
  if (data.message) return data.message
  if (data.errors) {
    const first = Object.values(data.errors)[0]
    if (Array.isArray(first)) return first[0]
  }
  return fallback
}

export default api
