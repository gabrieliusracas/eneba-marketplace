import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { request, type Resource } from '../api/client'
import { useCart } from './cart'

type OfferSource = { offerId: number; seller: string } | { slug: string }

export function AddToCartButton({ name, price, source, compact = false }: {
  name: string
  price: number | null
  source: OfferSource
  compact?: boolean
}) {
  const { add, busy } = useCart()
  const [pending, setPending] = useState(false)
  const label = pending ? 'Adding to cart…' : 'Add to cart'
  const seller = 'seller' in source ? ` from ${source.seller}` : ''

  async function handleClick() {
    if (busy || price === null) return
    setPending(true)
    try {
      await add(name, price, async () => {
        if ('offerId' in source) return source.offerId
        const { data } = await request<Resource<{ offers: { id: number; in_stock: boolean; price_minor: number | null }[] }>>(
          '/api/products/' + encodeURIComponent(source.slug),
        )
        return data.offers.find((offer) => offer.in_stock && offer.price_minor !== null)?.id
      })
    } finally {
      setPending(false)
    }
  }

  return (
    <button type="button"
      className={`ui-button ui-button-primary ${compact ? 'ui-button-compact' : 'gap-2 px-4 font-bold'}`}
      disabled={price === null}
      aria-disabled={busy || undefined}
      aria-label={`${label}: ${name}${seller}`}
      onClick={handleClick}>
      {!compact && <ShoppingCart size={18} aria-hidden="true" />}
      {label}
    </button>
  )
}
