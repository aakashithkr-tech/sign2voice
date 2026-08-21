const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api').replace(
  /\/$/,
  '',
)

/** Thrown for any failed API call — network failure, non-2xx response, or malformed body. */
export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/**
 * Thin JSON fetch wrapper shared by every module in src/services/api/.
 * Centralizes the base URL, JSON parsing, and error normalization so
 * components never call `fetch` directly and never see a raw network
 * error. Swapping the backend host is one env var (VITE_API_URL) — no
 * component changes needed.
 */
export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...init?.headers,
      },
    })
  } catch {
    throw new ApiError(
      'Could not reach the Sign2Voice backend. Check your connection and try again.',
      0,
    )
  }

  let body: unknown = null
  try {
    body = await response.json()
  } catch {
    // A response can legitimately have no JSON body (e.g. a 204) — that's fine.
  }

  if (!response.ok) {
    // Prefer the backend's own user-safe message (it already normalizes its
    // own errors — see backend/src/middleware/errorHandler.ts). Never
    // surface the raw status code or a technical string to the user.
    const message =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : response.status >= 500
          ? "Something went wrong on our end. Please try again."
          : "We couldn't complete that request. Please try again."
    throw new ApiError(message, response.status)
  }

  return body as T
}
