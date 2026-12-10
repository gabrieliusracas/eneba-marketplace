import { createContext, useContext } from 'react'

type PaginationSettings = {
  default_per_page: number
  max_per_page: number
  max_page: number
}

export type Settings = {
  cart: { max_offers: number; max_keys_per_offer: number }
  checkout: { max_total_minor: number; currency_code: string }
  catalog: PaginationSettings & { max_search_length: number }
  order_history: PaginationSettings
  registration: { min_password_length: number }
}

export type SettingsState = {
  settings?: Settings
  pending: boolean
  failed: boolean
}

export const SettingsContext = createContext<(SettingsState & { refresh: () => void }) | null>(null)

export function useSettings() {
  const context = useContext(SettingsContext)
  if (!context) throw new Error('useSettings requires SettingsProvider.')
  return context
}
