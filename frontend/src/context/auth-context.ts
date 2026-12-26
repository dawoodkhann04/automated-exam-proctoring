import { createContext } from "react"

import type { LoginInput, RegisterInput } from "@/services/authService"
import type { CurrentUser } from "@/types"

/** Everything a component can read or do about the logged-in user. */
export interface AuthContextValue {
  /** The logged-in user, or `null` when nobody is logged in. */
  user: CurrentUser | null
  login: (input: LoginInput) => Promise<CurrentUser>
  register: (input: RegisterInput) => Promise<CurrentUser>
  /** Logs out on the server too, then clears this browser. */
  logout: () => Promise<void>
  /** Replace the stored user details (e.g. after the profile was saved on the server). */
  updateUser: (user: CurrentUser) => void
  /** Store the new token the server sends after a password change. */
  replaceToken: (token: string) => void
}

/**
 * A React "context" is a value that any component can read without passing
 * it down through props. <AuthProvider> fills it in; useAuth() reads it.
 */
export const AuthContext = createContext<AuthContextValue | null>(null)
