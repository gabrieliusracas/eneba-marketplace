export function returnDestination(value: string | null) {
  if (!value?.startsWith('/') || value.startsWith('//') || value.includes('\\') ||
    [...value].some((character) => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) return '/'

  const url = new URL(value, window.location.origin)
  let pathname: string
  try {
    pathname = decodeURIComponent(url.pathname)
  } catch {
    return '/'
  }
  if (url.origin !== window.location.origin || pathname.startsWith('//') || pathname.includes('\\') ||
    /^\/(login|register|logout|api|sanctum)(\/|$)/i.test(pathname)) return '/'

  return url.pathname + url.search + url.hash
}

export function authUrl(path: '/login' | '/register', destination: string) {
  const safe = returnDestination(destination)
  return safe === '/' ? path : path + '?' + new URLSearchParams({ returnTo: safe })
}
