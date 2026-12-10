import { request } from './client'

function readCsrfToken() {
  const cookie = document.cookie.split('; ').find((value) => value.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : undefined
}

export function refreshCsrf() {
  return request<void>('/sanctum/csrf-cookie')
}

export async function csrfHeaders(): Promise<HeadersInit> {
  let token = readCsrfToken()
  if (!token) {
    await refreshCsrf()
    token = readCsrfToken()
  }
  if (!token) throw new Error('The server did not provide a CSRF cookie.')
  return { 'X-XSRF-TOKEN': token }
}
