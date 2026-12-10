import { describe, expect, it } from 'vitest'
import { returnDestination } from './authNavigation'

describe('post-authentication destination', () => {
  it('preserves local query and fragment', () => {
    expect(returnDestination('/orders?page=2#purchases')).toBe('/orders?page=2#purchases')
  })

  it.each([
    'https://other.example.test/orders',
    '//other.example.test',
    '/%2fother.example.test',
    '/%5cother.example.test',
    '/foo/../login',
    '/%61pi/user',
    '/sanctum/csrf-cookie',
    '/%zz',
  ])('falls back to the homepage for %s', (destination) => {
    expect(returnDestination(destination)).toBe('/')
  })
})
