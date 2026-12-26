import { useContext } from "react"

import { AuthContext } from "@/context/auth-context"

/**
 * Read the logged-in user and the login / register / logout actions.
 *
 * Example:  const { user, logout } = useAuth()
 */
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error("useAuth() must be used inside <AuthProvider>.")
  }
  return context
}
