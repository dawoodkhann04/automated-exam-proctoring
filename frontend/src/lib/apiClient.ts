import { TOKEN_STORAGE_KEY } from "@/config/storage"

/**
 * One small helper for every call to our backend.
 *
 * - Adds "Authorization: Bearer <token>" when the user is logged in.
 * - Unwraps the backend's reply shape { success, data, message, errors }.
 * - Throws an ApiError with the server's friendly message when something fails,
 *   so pages can show it with `error.message` (same as the mock services did).
 *
 * In development, "/api" is forwarded to the backend on port 5000 by Vite
 * (see vite.config.ts), so the browser never needs a different address.
 */
const API_BASE_URL = import.meta.env.VITE_API_URL ?? "/api"

/** Fired when the server says the login is no longer valid, so the app can log out. */
export const SESSION_EXPIRED_EVENT = "exam-proctor:session-expired"

export class ApiError extends Error {
  /** HTTP status code (0 when the server could not be reached). */
  readonly status: number
  /** Per-field messages from server validation, e.g. { email: "Enter a valid email address." } */
  readonly fieldErrors: Record<string, string>

  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.fieldErrors = fieldErrors
  }
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_STORAGE_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_STORAGE_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_STORAGE_KEY),
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE"
  body?: unknown
}

interface ApiReply<T> {
  success: boolean
  data?: T
  message?: string
  errors?: Record<string, string>
}

export async function apiRequest<T = void>(path: string, { method = "GET", body }: RequestOptions = {}): Promise<T> {
  const token = tokenStorage.get()
  const headers: Record<string, string> = { Accept: "application/json" }
  if (body !== undefined) headers["Content-Type"] = "application/json"
  if (token) headers.Authorization = `Bearer ${token}`

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new ApiError("Cannot reach the server. Check your internet connection and try again.", 0)
  }

  const reply = (await response.json().catch(() => ({}))) as ApiReply<T>

  if (!response.ok || !reply.success) {
    // A logged-in request was refused: the token expired or was logged out elsewhere.
    if (response.status === 401 && token) window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
    throw new ApiError(
      reply.message ?? (response.status >= 500 ? "The server had a problem. Please try again." : "Request failed."),
      response.status,
      reply.errors,
    )
  }

  return reply.data as T
}
