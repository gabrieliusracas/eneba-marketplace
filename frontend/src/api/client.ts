export type ApiProblem = {
  code?: string
  message?: string
  errors?: Record<string, string[]>
  items?: unknown[]
}

export class ApiError extends Error {
  readonly status: number
  readonly problem: ApiProblem
  readonly retryAfter: string | null

  constructor(status: number, problem: ApiProblem, retryAfter: string | null) {
    super(problem.message ?? 'The request could not be completed.')
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
    this.retryAfter = retryAfter
  }
}

export type Resource<T> = { data: T }

export const sessionRejectedEvent = 'marketplace:session-rejected'

export async function request<T>(
  path: string,
  { body, headers, ...options }: Omit<RequestInit, 'body'> & { body?: unknown } = {},
): Promise<T> {
  const url = new URL(path, window.location.origin)
  if (!path.startsWith('/') || url.origin !== window.location.origin) {
    throw new TypeError('API requests must use same-origin paths.')
  }

  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (body !== undefined) requestHeaders.set('Content-Type', 'application/json')

  const response = await fetch(url, {
    ...options,
    headers: requestHeaders,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const isJson = response.headers.get('Content-Type')?.includes('application/json')
  if (!response.ok) {
    const payload: unknown = isJson ? await response.json().catch(() => undefined) : undefined
    const problem = payload && typeof payload === 'object' ? payload as ApiProblem : {}
    if (response.status === 401 && problem.code === 'unauthenticated' && url.pathname !== '/api/user') {
      window.dispatchEvent(new Event(sessionRejectedEvent))
    }
    throw new ApiError(response.status, problem, response.headers.get('Retry-After'))
  }
  if (response.status === 204) return undefined as T
  if (!isJson) throw new Error('The server returned an unexpected response.')
  return response.json() as Promise<T>
}
