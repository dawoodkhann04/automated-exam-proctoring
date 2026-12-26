import { Link } from "react-router"

import { Logo } from "@/components/common/Logo"
import { Button } from "@/components/ui/button"

/** Shown for any URL that doesn't match a route. */
export function NotFoundPage() {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <div className="space-y-2">
        <p className="text-sm font-medium text-primary">404</p>
        <h1 className="text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-sm text-muted-foreground">The page you are looking for doesn&apos;t exist or has been moved.</p>
      </div>
      <Button asChild>
        <Link to="/">Go to home</Link>
      </Button>
    </div>
  )
}
