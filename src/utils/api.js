import { getAccessToken, signOutAdmin } from './session'

const API_BASE_URL = (import.meta.env.VITE_ADMIN_API_URL || '').replace(/\/$/, '')

export function getAdminApiBaseUrl() {
  return API_BASE_URL
}

function clearSessionOnUnauthorized(status, message) {
  const text = String(message || '')
  if (status === 401 || /unauthorized|jwt expired|invalid token|not signed in/i.test(text)) {
    signOutAdmin()
  }
}

export async function adminApi(path, options = {}) {
  if (!API_BASE_URL) {
    throw new Error('VITE_ADMIN_API_URL is not configured')
  }

  const { auth = false, headers: customHeaders, ...rest } = options
  const headers = {
    'Content-Type': 'application/json',
    ...(customHeaders || {}),
  }

  if (auth) {
    const token = getAccessToken()
    if (!token) {
      signOutAdmin()
      throw new Error('You are not signed in')
    }
    headers.Authorization = `Bearer ${token}`
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    headers,
  })

  let body = null
  try {
    body = await response.json()
  } catch {
    body = null
  }

  if (!response.ok || body?.isSuccess === false) {
    const message =
      body?.message ||
      (typeof body === 'string' ? body : null) ||
      `Request failed (${response.status})`
    clearSessionOnUnauthorized(response.status, message)
    const error = new Error(message)
    error.status = response.status
    error.data = body?.data ?? null
    throw error
  }

  return body?.data !== undefined ? body.data : body
}
