import { apiRequest } from "@/lib/apiClient"
import type { CurrentUser, UserRole } from "@/types"

/**
 * Authentication service — talks to the real backend (/api/auth/...).
 *
 * Pages call these functions without knowing how they work inside, so moving
 * from the old mock to the real API did not change any page.
 * The backend checks every rule again; the browser is never trusted.
 */

export interface LoginInput {
  email: string
  password: string
}

export interface RegisterInput {
  name: string
  email: string
  password: string
  role: UserRole
}

/** What login and register return: the user plus their login token (JWT). */
export interface AuthSession {
  user: CurrentUser
  token: string
}

/** Password of the demo accounts created by `npm run seed` in backend/. Shown on the login page. */
export const DEMO_PASSWORD = "Password123"

function login(input: LoginInput) {
  return apiRequest<AuthSession>("/auth/login", { method: "POST", body: input })
}

function register(input: RegisterInput) {
  return apiRequest<AuthSession>("/auth/register", { method: "POST", body: input })
}

/** Who is logged in? Also proves the saved token is still valid. */
async function getMe(): Promise<CurrentUser> {
  const { user } = await apiRequest<{ user: CurrentUser }>("/auth/me")
  return user
}

/** Save profile changes. An empty phone removes it. Email can't be changed. */
async function updateProfile(changes: { name: string; phone?: string }): Promise<CurrentUser> {
  const { user } = await apiRequest<{ user: CurrentUser }>("/auth/me", { method: "PATCH", body: changes })
  return user
}

/**
 * Change the password. The server signs out every other device and returns
 * a fresh token for this one.
 */
async function changePassword(currentPassword: string, newPassword: string): Promise<string> {
  const { token } = await apiRequest<{ token: string }>("/auth/change-password", {
    method: "POST",
    body: { currentPassword, newPassword },
  })
  return token
}

/** Secure logout (FR-03): the server makes this login token unusable. */
function logout() {
  return apiRequest("/auth/logout", { method: "POST" })
}

export const authService = { login, register, getMe, updateProfile, changePassword, logout }
