import { request } from './client'

function readCsrfToken() {
  const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : undefined
}

export function refreshCsrf(signal?: AbortSignal) {
  return request<void>('/sanctum/csrf-cookie', { signal })
}

export async function csrfHeaders(signal?: AbortSignal): Promise<HeadersInit> {
  let token = readCsrfToken()
  if (!token) {
    await refreshCsrf(signal)
    token = readCsrfToken()
  }
  if (!token) throw new Error('The server did not provide a CSRF cookie.')
  return { 'X-XSRF-TOKEN': token }
}
