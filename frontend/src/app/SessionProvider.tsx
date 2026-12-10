import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, request, sessionRejectedEvent } from '../api/client'
import { authRequest } from '../auth/authRequest'
import { SessionContext, type Account, type Session } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const [revision, setRevision] = useState(0)
  const [authenticating, setAuthenticating] = useState(false)
  const authenticationInFlight = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    request<Account>('/api/user', { signal: controller.signal })
      .then((account) => {
        if (!controller.signal.aborted) setSession({ status: 'authenticated', account })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setSession({ status: error instanceof ApiError && error.status === 401 ? 'guest' : 'error' })
      })
    return () => controller.abort()
  }, [revision])

  const refresh = useCallback(() => {
    setSession({ status: 'loading' })
    setRevision((value) => value + 1)
  }, [])

  async function authenticate(path: '/login' | '/register', body: object) {
    if (authenticationInFlight.current) return
    authenticationInFlight.current = true
    setAuthenticating(true)
    try {
      await authRequest(path, body)
      refresh()
    } catch (error) {
      if (!(error instanceof ApiError) || error.status !== 409 || error.problem.code !== 'already_signed_in') throw error
      refresh()
    } finally {
      authenticationInFlight.current = false
      setAuthenticating(false)
    }
  }

  useEffect(() => {
    function recheck() {
      setRevision((value) => value + 1)
    }
    window.addEventListener('focus', recheck)
    window.addEventListener(sessionRejectedEvent, refresh)
    return () => {
      window.removeEventListener('focus', recheck)
      window.removeEventListener(sessionRejectedEvent, refresh)
    }
  }, [refresh])

  return <SessionContext.Provider value={{ session, refresh, authenticating, authenticate }}>{children}</SessionContext.Provider>
}
