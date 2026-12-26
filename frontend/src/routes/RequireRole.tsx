import type { ReactNode } from "react"
import { Navigate } from "react-router"

import { useAuth } from "@/hooks/useAuth"
import type { UserRole } from "@/types"

/**
 * Only shows `children` to a logged-in user with the right role.
 * - not logged in → login page
 * - wrong role (e.g. a student opening an examiner page) → their own dashboard
 *
 * This only improves the user experience. Real security (checking the JWT
 * and role on every API request) is built in the backend in Phase 2.
 */
export function RequireRole({ role, children }: { role: UserRole; children: ReactNode }) {
  const { user } = useAuth()

  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={`/${user.role}`} replace />

  return children
}
