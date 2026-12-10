import { ApiError, request } from '../api/client'
import { csrfHeaders, refreshCsrf } from '../api/csrf'

export async function authRequest(path: '/login' | '/register' | '/logout', body?: unknown) {
  const submit = async () => request(path, { method: 'POST', headers: await csrfHeaders(), body })
  try {
    return await submit()
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 419) throw error
    // Laravel rejects a CSRF mismatch before running the account action.
    await refreshCsrf()
    return submit()
  }
}
