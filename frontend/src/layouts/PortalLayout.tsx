import { Outlet } from "react-router"

import { NavigationProgress } from "@/components/common/NavigationProgress"
import { AppShell } from "@/components/layout/AppShell"
import { useAuth } from "@/hooks/useAuth"
import { RequireRole } from "@/routes/RequireRole"
import type { UserRole } from "@/types"

/**
 * Wraps every student page (role="student") or examiner page (role="examiner")
 * in the sidebar + top bar frame, after checking the user may see it.
 */
export function PortalLayout({ role }: { role: UserRole }) {
  return (
    <RequireRole role={role}>
      <PortalFrame />
    </RequireRole>
  )
}

function PortalFrame() {
  const { user } = useAuth()
  if (!user) return null // never happens: RequireRole already checked

  return (
    <AppShell user={user}>
      <NavigationProgress />
      <Outlet />
    </AppShell>
  )
}
