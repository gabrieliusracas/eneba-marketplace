import { createContext, useContext } from 'react'

export type Account = { id: number; name: string; email: string }

export type Session =
  | { status: 'loading' | 'guest' | 'error' }
  | { status: 'authenticated'; account: Account }

export const SessionContext = createContext<{
  session: Session
  refresh: () => void
  authenticating: boolean
  authenticate: (path: '/login' | '/register', body: object) => Promise<void>
} | null>(null)

export function useSession() {
  const context = useContext(SessionContext)
  if (!context) throw new Error('useSession requires SessionProvider.')
  return context
}
