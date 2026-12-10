export const platformLabels = {
  steam: 'Steam',
  xbox: 'Xbox',
  playstation: 'PlayStation',
  nintendo_switch: 'Nintendo Switch',
}

export const regionLabels = { global: 'Global', europe: 'Europe' }

const euro = new Intl.NumberFormat('en-IE', { style: 'currency', currency: 'EUR' })

export function formatEuro(minor: number) {
  return euro.format(minor / 100)
}

export type CatalogProduct = {
  id: number
  slug: string
  name: string
  platform: keyof typeof platformLabels
  region: 'global' | 'europe'
  image_url: string
  lowest_price_minor: number | null
  currency_code: 'EUR'
}
