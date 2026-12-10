import { expect, it } from 'vitest'
import { cartStorageKey, readCart } from './cart'

it('loads a legacy guest cart and discards malformed and duplicate lines', () => {
  localStorage.setItem(cartStorageKey, JSON.stringify([
    { offer_id: 1, quantity: 2 },
    { offer_id: 1, quantity: 4 },
    { offer_id: '2', quantity: 1 },
    { offer_id: 3, quantity: 51 },
    null,
  ]))
  expect(readCart().items).toEqual([{ offer_id: 1, quantity: 2 }])
})

it('recovers from invalid stored JSON with an empty cart', () => {
  localStorage.setItem(cartStorageKey, '{')
  expect(readCart().items).toEqual([])
})
