import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { request, type Resource } from '../api/client'
import { SettingsContext, type Settings, type SettingsState } from './settings'

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<SettingsState>({ pending: true, failed: false })
  const inFlight = useRef<Promise<Resource<Settings>> | undefined>(undefined)
  const { pending } = state

  useEffect(() => {
    if (!pending) return

    let active = true
    inFlight.current ??= request<Resource<Settings>>('/api/settings')
      .finally(() => { inFlight.current = undefined })
    inFlight.current
      .then(({ data }) => {
        if (active) setState({ settings: data, pending: false, failed: false })
      })
      .catch(() => {
        if (active) {
          setState((current) => ({ ...current, pending: false, failed: true }))
        }
      })
    return () => { active = false }
  }, [pending])

  const refresh = useCallback(() => {
    setState((current) => current.pending ? current : { ...current, pending: true, failed: false })
  }, [])

  return <SettingsContext.Provider value={{ ...state, refresh }}>{children}</SettingsContext.Provider>
}
