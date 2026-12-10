import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, expect, vi } from 'vitest'

const unexpectedRequests: string[] = []

beforeEach(() => {
  window.history.replaceState(null, '', '/')
  document.cookie = 'XSRF-TOKEN=testing; Path=/'
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  sessionStorage.clear()
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; Path=/'
  vi.unstubAllGlobals()
  expect(unexpectedRequests.splice(0)).toEqual([])
})

export function stubFetch(routes: Record<string, (init: RequestInit) => Response | Promise<Response>>) {
  vi.stubGlobal('fetch', vi.fn(async (url: URL, init: RequestInit) => {
    const key = (init.method ?? 'GET') + ' ' + url.pathname
    const handler = Object.hasOwn(routes, key) ? routes[key] : undefined
    if (!handler) {
      unexpectedRequests.push(key)
      throw new Error('Unexpected request: ' + key)
    }
    return handler(init)
  }))
}
