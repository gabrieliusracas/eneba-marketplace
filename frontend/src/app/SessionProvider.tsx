import { useEffect, useState, type ReactNode } from 'react'
import { ApiError, request } from '../api/client'
import { SessionContext, type Account, type Session } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>({ status: 'loading' })
  const [revision, setRevision] = useState(0)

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

  function refresh() {
    setSession({ status: 'loading' })
    setRevision((value) => value + 1)
  }

  return <SessionContext.Provider value={{ session, refresh }}>{children}</SessionContext.Provider>
}
