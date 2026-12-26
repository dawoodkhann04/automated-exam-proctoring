import { SearchX } from "lucide-react"
import { Link } from "react-router"

import { EmptyState } from "@/components/common/EmptyState"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/hooks/useAuth"

/** 404 inside a portal: keeps the sidebar so the user isn't lost. */
export function PortalNotFoundPage() {
  const { user } = useAuth()
  return (
    <EmptyState
      icon={SearchX}
      title="Page not found"
      description="This page doesn't exist. Use the menu to find what you're looking for."
      action={
        <Button asChild size="sm" variant="outline">
          <Link to={`/${user?.role ?? ""}`}>Go to dashboard</Link>
        </Button>
      }
    />
  )
}
