import { Navigate, Outlet } from "react-router"

import { useAuth } from "@/hooks/useAuth"

/**
 * For pages only logged-out visitors should see (login, register).
 * If someone is already logged in, send them to their dashboard instead.
 */
export function GuestOnly() {
  const { user } = useAuth()
  if (user) return <Navigate to={`/${user.role}`} replace />
  return <Outlet />
}

/** "/" has no page of its own: go to the dashboard, or to login. */
export function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? `/${user.role}` : "/login"} replace />
}
