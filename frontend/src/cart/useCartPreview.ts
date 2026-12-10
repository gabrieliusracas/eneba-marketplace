import { useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { useSettings } from '../app/settings'
import { previewCart, useCart, type CartItem, type CartPreview } from './cart'

export function useCartPreview(trackPrices = false) {
  const { items, rememberPrices } = useCart()
  const { settings, pending: settingsPending, refresh } = useSettings()
  const [attempt, setAttempt] = useState(0)
  const [read, setRead] = useState<{
    items: CartItem[]
    attempt: number
    data?: CartPreview
    failed?: boolean
  }>()
  const limits = settings?.cart
  const overLimit = limits && (items.length > limits.max_offers ||
    items.some(({ quantity }) => quantity > limits.max_keys_per_offer))
  const canPreview = items.length > 0 && !!limits && !overLimit

  useEffect(() => {
    if (!canPreview) return
    const controller = new AbortController()
    previewCart(items, controller.signal).then(({ data }) => {
      if (controller.signal.aborted) return
      if (trackPrices) rememberPrices(data.items)
      setRead({ items, attempt, data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 422) refresh()
      setRead((previous) => ({ items, attempt, failed: true, data: previous?.data }))
    })
    return () => controller.abort()
  }, [items, attempt, canPreview, trackPrices, rememberPrices, refresh])

  const current = read?.items === items && read.attempt === attempt
  const failed = (current && read.failed) || (!limits && !settingsPending)

  return {
    preview: current && !failed && canPreview ? read.data : undefined,
    previousLines: read?.data?.items,
    waiting: (canPreview && !current) || (!limits && settingsPending),
    failed,
    blockedLimits: overLimit ? limits : undefined,
    maxQuantity: limits?.max_keys_per_offer,
    retry: () => limits ? setAttempt((value) => value + 1) : refresh(),
  }
}
