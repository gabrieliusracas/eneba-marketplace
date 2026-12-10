export const platformLabels = {
  steam: 'Steam',
  xbox: 'Xbox',
  playstation: 'PlayStation',
  nintendo_switch: 'Nintendo Switch',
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
